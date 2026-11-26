package com.trackrebels.backend.service;

import java.util.Locale;
import java.util.Optional;
import java.util.Objects;
import org.springframework.stereotype.Service;

import com.trackrebels.backend.entity.Entrenador;
import com.trackrebels.backend.entity.User;
import com.trackrebels.backend.repository.EntrenadorRepository;
import com.trackrebels.backend.repository.UserRepository;

@Service
public class UserService {
    private final UserRepository userRepository;
    private final EntrenadorRepository entrenadorRepository;
    private final AdminAccountConfig adminAccountConfig;

    public UserService(
            UserRepository userRepository,
            EntrenadorRepository entrenadorRepository,
            AdminAccountConfig adminAccountConfig) {
        this.userRepository = userRepository;
        this.entrenadorRepository = entrenadorRepository;
        this.adminAccountConfig = adminAccountConfig;
    }

    public Optional<User> findByAuthUserId(String authUserId) {
        return userRepository.findByAuthUserId(authUserId).map(this::synchronizeAdminRole);
    }

    public Optional<User> findByAuthUserIdOrEmail(String authUserId, String email) {
        if (authUserId != null && !authUserId.isBlank()) {
            Optional<User> byAuthUserId = findByAuthUserId(authUserId);
            if (byAuthUserId.isPresent()) {
                return byAuthUserId;
            }
        }

        if (email == null || email.isBlank()) {
            return Optional.empty();
        }

        String normalizedEmail = email.trim().toLowerCase(Locale.ROOT);
        return userRepository.findByEmail(normalizedEmail)
                .map(user -> {
                    if (user.getAuthUserId() == null || user.getAuthUserId().isBlank()) {
                        user.setAuthUserId(authUserId);
                        userRepository.save(user);
                    }
                    return synchronizeAdminRole(user);
                });
    }

    public User createProfile(String authUserId, String name, String email) {
        if (authUserId == null || !authUserId.matches(
                "^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$")) {
            throw new IllegalArgumentException("La identidad de Supabase no es válida");
        }
        if (name == null || name.trim().length() < 2) {
            throw new IllegalArgumentException("El nombre es obligatorio");
        }
        if (name.trim().length() > 100) {
            throw new IllegalArgumentException("El nombre no puede superar 100 caracteres");
        }
        if (email == null || email.trim().length() > 254
                || !email.trim().matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$")) {
            throw new IllegalArgumentException("Ingresa un correo válido");
        }
        String normalizedEmail = email.trim().toLowerCase(java.util.Locale.ROOT);
        Optional<User> emailOwner = userRepository.findByEmail(normalizedEmail);
        User user = userRepository.findByAuthUserId(authUserId).orElseGet(() -> {
            User existing = emailOwner.orElse(null);
            if (existing != null && existing.getAuthUserId() != null
                    && !existing.getAuthUserId().equals(authUserId)) {
                throw new IllegalArgumentException("Ese correo ya está asociado a otra cuenta");
            }
            if (existing != null) return existing;
            User created = new User();
            created.setRole("USER");
            created.setEmail(normalizedEmail);
            return created;
        });
        if (emailOwner.isPresent() && !Objects.equals(emailOwner.get().getId(), user.getId())) {
            throw new IllegalArgumentException("Ese correo ya está asociado a otra cuenta");
        }
        if (adminAccountConfig.isAdminEmail(normalizedEmail)) {
            user.setRole("ADMIN");
        } else {
            Optional<Entrenador> assignedCoach = entrenadorRepository.findByAccountEmailIgnoreCase(normalizedEmail);
            assignedCoach.ifPresent(coach -> {
                user.setRole("COACH");
                user.setCoachId(coach.getId());
            });
        }
        user.setAuthUserId(authUserId);
        user.setEmail(normalizedEmail);
        user.setName(name.trim());
        user.setPassword(null);
        return userRepository.save(user);
    }

    private User synchronizeAdminRole(User user) {
        if (adminAccountConfig.isAdminEmail(user.getEmail())) {
            if (!"ADMIN".equals(user.getRole())) {
                user.setRole("ADMIN");
                return userRepository.save(user);
            }
            return user;
        }

        if ("ADMIN".equals(user.getRole())) {
            Optional<Entrenador> assignedCoach = entrenadorRepository.findByAccountEmailIgnoreCase(user.getEmail());
            user.setRole(assignedCoach.isPresent() ? "COACH" : "USER");
            user.setCoachId(assignedCoach.map(Entrenador::getId).orElse(null));
            return userRepository.save(user);
        }
        return user;
    }
}
