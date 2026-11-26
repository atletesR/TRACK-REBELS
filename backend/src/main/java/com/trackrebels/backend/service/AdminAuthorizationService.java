package com.trackrebels.backend.service;

import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.stereotype.Service;

import com.trackrebels.backend.repository.UserRepository;

@Service("adminAuthorizationService")
public class AdminAuthorizationService {
    private final UserRepository userRepository;
    private final AdminAccountConfig adminAccountConfig;

    public AdminAuthorizationService(UserRepository userRepository, AdminAccountConfig adminAccountConfig) {
        this.userRepository = userRepository;
        this.adminAccountConfig = adminAccountConfig;
    }

    public boolean isAdmin(Authentication authentication) {
        if (!(authentication instanceof JwtAuthenticationToken jwtAuthentication)
                || !authentication.isAuthenticated()) {
            return false;
        }

        String authUserId = jwtAuthentication.getToken().getSubject();
        String email = jwtAuthentication.getToken().getClaimAsString("email");
        if (!adminAccountConfig.isAdminEmail(email)) {
            return false;
        }

        return userRepository.findByAuthUserId(authUserId)
                .filter(user -> "ADMIN".equals(user.getRole()))
                .filter(user -> email.equalsIgnoreCase(user.getEmail()))
                .isPresent();
    }
}
