package com.trackrebels.backend.service;

import java.util.Optional;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.trackrebels.backend.entity.User;
import com.trackrebels.backend.repository.UserRepository;

@Service
public class SessionUserService {
    private final UserRepository userRepository;

    public SessionUserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    public String requireAuthUserId(Authentication authentication) {
        if (!(authentication instanceof JwtAuthenticationToken jwtAuthentication)
                || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Inicia sesión para continuar");
        }
        return jwtAuthentication.getToken().getSubject();
    }

    public User requireUser(Authentication authentication) {
        String authUserId = requireAuthUserId(authentication);
        return userRepository.findByAuthUserId(authUserId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.FORBIDDEN,
                        "Completa tu perfil para continuar"));
    }

    public Optional<User> optionalUser(Authentication authentication) {
        if (!(authentication instanceof JwtAuthenticationToken jwtAuthentication)
                || !authentication.isAuthenticated()) {
            return Optional.empty();
        }
        return userRepository.findByAuthUserId(jwtAuthentication.getToken().getSubject());
    }
}
