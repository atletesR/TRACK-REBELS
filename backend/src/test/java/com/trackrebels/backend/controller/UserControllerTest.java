package com.trackrebels.backend.controller;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;

import com.trackrebels.backend.entity.User;
import com.trackrebels.backend.repository.EntrenadorRepository;
import com.trackrebels.backend.repository.UserRepository;
import com.trackrebels.backend.service.AdminAccountConfig;
import com.trackrebels.backend.service.UserService;

class UserControllerTest {

    @Test
    void shouldCreateProfileLinkedToSupabaseIdentityWithoutSavingPassword() {
        UserRepository userRepository = mock(UserRepository.class);
        EntrenadorRepository entrenadorRepository = mock(EntrenadorRepository.class);
        UserService userService = new UserService(userRepository, entrenadorRepository, new AdminAccountConfig(""));
        String authUserId = "a18f3cb5-460b-4d24-8e51-a1642453c872";

        when(userRepository.findByAuthUserId(authUserId)).thenReturn(Optional.empty());
        when(userRepository.findByEmail("ana@test.com")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User user = invocation.getArgument(0);
            user.setId(1L);
            return user;
        });

        User createdUser = userService.createProfile(authUserId, "Ana", " ANA@Test.com ");

        assertEquals(1L, createdUser.getId());
        assertEquals(authUserId, createdUser.getAuthUserId());
        assertEquals("Ana", createdUser.getName());
        assertEquals("ana@test.com", createdUser.getEmail());
        assertEquals("USER", createdUser.getRole());
        assertNull(createdUser.getPassword());
    }

    @Test
    void shouldLinkVerifiedEmailToLegacyProfileAndRemoveOldPasswordHash() {
        UserRepository userRepository = mock(UserRepository.class);
        EntrenadorRepository entrenadorRepository = mock(EntrenadorRepository.class);
        UserService userService = new UserService(userRepository, entrenadorRepository, new AdminAccountConfig(""));
        String authUserId = "a18f3cb5-460b-4d24-8e51-a1642453c872";
        User legacyUser = new User("Ana", "ana@test.com", "$2a$old-hash", "USER");
        legacyUser.setId(5L);

        when(userRepository.findByAuthUserId(authUserId)).thenReturn(Optional.empty());
        when(userRepository.findByEmail("ana@test.com")).thenReturn(Optional.of(legacyUser));
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> invocation.getArgument(0));

        User linkedUser = userService.createProfile(authUserId, "Ana María", "ana@test.com");

        assertEquals(5L, linkedUser.getId());
        assertEquals(authUserId, linkedUser.getAuthUserId());
        assertEquals("Ana María", linkedUser.getName());
        assertNull(linkedUser.getPassword());
    }

    @Test
    void shouldResolveExistingUserByEmailWhenAuthUserIdWasNotPersisted() {
        UserRepository userRepository = mock(UserRepository.class);
        EntrenadorRepository entrenadorRepository = mock(EntrenadorRepository.class);
        UserService userService = new UserService(userRepository, entrenadorRepository, new AdminAccountConfig(""));
        String authUserId = "a18f3cb5-460b-4d24-8e51-a1642453c872";
        User existing = new User("Ana", "ana@test.com", null, "USER");
        existing.setId(9L);

        when(userRepository.findByAuthUserId(authUserId)).thenReturn(Optional.empty());
        when(userRepository.findByEmail("ana@test.com")).thenReturn(Optional.of(existing));
        when(userRepository.save(existing)).thenAnswer(invocation -> invocation.getArgument(0));

        User resolved = userService.findByAuthUserIdOrEmail(authUserId, "ana@test.com").orElseThrow();

        assertEquals(existing.getId(), resolved.getId());
        assertEquals(authUserId, resolved.getAuthUserId());
    }

    @Test
    void shouldAssignAdminRoleOnlyToConfiguredEmail() {
        UserRepository userRepository = mock(UserRepository.class);
        EntrenadorRepository entrenadorRepository = mock(EntrenadorRepository.class);
        UserService userService = new UserService(
                userRepository, entrenadorRepository, new AdminAccountConfig("admin@test.com"));
        String authUserId = "a18f3cb5-460b-4d24-8e51-a1642453c872";

        when(userRepository.findByAuthUserId(authUserId)).thenReturn(Optional.empty());
        when(userRepository.findByEmail("admin@test.com")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(invocation -> {
            User user = invocation.getArgument(0);
            user.setId(7L);
            return user;
        });

        User admin = userService.createProfile(authUserId, "Admin", "ADMIN@Test.com");

        assertEquals("ADMIN", admin.getRole());
    }

    @Test
    void shouldPromoteExistingAccountWhenItsEmailIsConfiguredAsAdmin() {
        UserRepository userRepository = mock(UserRepository.class);
        EntrenadorRepository entrenadorRepository = mock(EntrenadorRepository.class);
        UserService userService = new UserService(
                userRepository, entrenadorRepository, new AdminAccountConfig("admin@test.com"));
        User existing = new User("Admin", "admin@test.com", null, "USER");
        existing.setId(7L);
        when(userRepository.findByAuthUserId("auth-user-id")).thenReturn(Optional.of(existing));
        when(userRepository.save(existing)).thenReturn(existing);

        User promoted = userService.findByAuthUserId("auth-user-id").orElseThrow();

        assertEquals("ADMIN", promoted.getRole());
    }
}
