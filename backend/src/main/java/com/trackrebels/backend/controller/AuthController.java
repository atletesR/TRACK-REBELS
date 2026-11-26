package com.trackrebels.backend.controller;

import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import com.trackrebels.backend.entity.User;
import com.trackrebels.backend.service.SessionUserService;
import com.trackrebels.backend.service.SupabaseAuthService;
import com.trackrebels.backend.service.UserService;

@RestController
@RequestMapping("/api/auth")
public class AuthController {
    private final UserService userService;
    private final SessionUserService sessionUserService;
    private final SupabaseAuthService supabaseAuthService;

    public AuthController(
            UserService userService,
            SessionUserService sessionUserService,
            SupabaseAuthService supabaseAuthService) {
        this.userService = userService;
        this.sessionUserService = sessionUserService;
        this.supabaseAuthService = supabaseAuthService;
    }

    @GetMapping("/profile")
    public ResponseEntity<Map<String, Object>> currentProfile(Authentication authentication) {
        String authUserId = sessionUserService.requireAuthUserId(authentication);
        String email = authentication instanceof JwtAuthenticationToken jwtAuthentication
                ? jwtAuthentication.getToken().getClaimAsString("email")
                : null;
        return userService.findByAuthUserIdOrEmail(authUserId, email)
                .map(user -> ResponseEntity.ok(toResponse(user)))
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PostMapping("/profile")
    public ResponseEntity<Map<String, Object>> createProfile(
            @RequestBody ProfileRequest request, Authentication authentication) {
        if (!(authentication instanceof JwtAuthenticationToken jwtAuthentication)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Inicia sesión para continuar");
        }
        String email = jwtAuthentication.getToken().getClaimAsString("email");
        String authUserId = sessionUserService.requireAuthUserId(authentication);
        supabaseAuthService.requireVerifiedEmail(
                jwtAuthentication.getToken().getTokenValue(), authUserId, email == null ? "" : email);
        try {
            User user = userService.createProfile(
                    authUserId, request.name(), email);
            return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(user));
        } catch (IllegalArgumentException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, exception.getMessage());
        }
    }

    private static Map<String, Object> toResponse(User user) {
        return Map.of(
                "id", user.getId(),
                "name", user.getName(),
                "email", user.getEmail(),
                "role", user.getRole(),
                "coachId", user.getCoachId() == null ? "" : user.getCoachId());
    }

    public record ProfileRequest(String name) {}
}
