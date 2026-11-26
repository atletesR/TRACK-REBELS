package com.trackrebels.backend.service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;

import com.fasterxml.jackson.annotation.JsonProperty;

@Service
public class SupabaseAuthService {
    private final String supabaseUrl;
    private final String publishableKey;

    public SupabaseAuthService(
            @Value("${supabase.auth.url:}") String supabaseUrl,
            @Value("${supabase.auth.publishable-key:}") String publishableKey) {
        this.supabaseUrl = supabaseUrl;
        this.publishableKey = publishableKey;
    }

    public void requireVerifiedEmail(String accessToken, String authUserId, String email) {
        if (supabaseUrl.isBlank() || publishableKey.isBlank()) {
            throw new IllegalStateException("Configura SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY en el backend");
        }

        SupabaseUser user;
        try {
            user = RestClient.builder()
                    .baseUrl(supabaseUrl)
                    .build()
                    .get()
                    .uri("/auth/v1/user")
                    .header("apikey", publishableKey)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                    .retrieve()
                    .body(SupabaseUser.class);
        } catch (RestClientResponseException exception) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED,
                    "No se pudo validar la identidad de Supabase", exception);
        }

        if (user == null || !authUserId.equals(user.id())
                || user.email() == null || !email.equalsIgnoreCase(user.email())
                || user.emailConfirmedAt() == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Verifica tu correo antes de completar el perfil");
        }
    }

    private record SupabaseUser(
            String id,
            String email,
            @JsonProperty("email_confirmed_at") String emailConfirmedAt) {}
}
