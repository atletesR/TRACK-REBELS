package com.trackrebels.backend.service;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import com.trackrebels.backend.entity.User;
import com.trackrebels.backend.repository.UserRepository;

class AdminAuthorizationServiceTest {
    private static final String AUTH_USER_ID = "a18f3cb5-460b-4d24-8e51-a1642453c872";

    @Test
    void permitsConfiguredAdminWithMatchingProfileAndRole() {
        UserRepository userRepository = mock(UserRepository.class);
        User admin = new User("Admin", "admin@test.com", null, "ADMIN");
        when(userRepository.findByAuthUserId(AUTH_USER_ID)).thenReturn(Optional.of(admin));
        AdminAuthorizationService service = new AdminAuthorizationService(
                userRepository, new AdminAccountConfig("admin@test.com"));

        assertTrue(service.isAdmin(authentication("admin@test.com")));
    }

    @Test
    void deniesUserWhoIsNotOnTheBackendAllowlist() {
        UserRepository userRepository = mock(UserRepository.class);
        AdminAuthorizationService service = new AdminAuthorizationService(
                userRepository, new AdminAccountConfig("admin@test.com"));

        assertFalse(service.isAdmin(authentication("other@test.com")));
    }

    @Test
    void deniesConfiguredEmailWithoutAdminProfileRole() {
        UserRepository userRepository = mock(UserRepository.class);
        User user = new User("Admin", "admin@test.com", null, "USER");
        when(userRepository.findByAuthUserId(AUTH_USER_ID)).thenReturn(Optional.of(user));
        AdminAuthorizationService service = new AdminAuthorizationService(
                userRepository, new AdminAccountConfig("admin@test.com"));

        assertFalse(service.isAdmin(authentication("admin@test.com")));
    }

    private static Authentication authentication(String email) {
        var jwt = org.springframework.security.oauth2.jwt.Jwt.withTokenValue("token")
                .header("alg", "none")
                .subject(AUTH_USER_ID)
                .claim("email", email)
                .build();
        return new JwtAuthenticationToken(jwt, List.of(new SimpleGrantedAuthority("ROLE_USER")));
    }
}
