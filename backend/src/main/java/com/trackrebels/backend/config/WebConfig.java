package com.trackrebels.backend.config;

import java.net.URI;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

@Configuration
public class WebConfig {

    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${app.frontend-url:http://localhost:3000}") String frontendUrl) {
        CorsConfiguration config = new CorsConfiguration();
        Set<String> allowedOrigins = new LinkedHashSet<>(List.of(
            "http://localhost:3000",
            "http://127.0.0.1:3000",
            "http://localhost:5173",
            "http://127.0.0.1:5173"
        ));
        if (frontendUrl != null && !frontendUrl.isBlank()) {
            URI frontendUri = URI.create(frontendUrl.trim());
            if (frontendUri.getScheme() == null || frontendUri.getRawAuthority() == null) {
                throw new IllegalArgumentException("APP_FRONTEND_URL debe ser un origen web válido");
            }
            allowedOrigins.add(frontendUri.getScheme() + "://" + frontendUri.getRawAuthority());
        }
        config.setAllowedOrigins(new ArrayList<>(allowedOrigins));
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setAllowCredentials(true);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**", config);
        return source;
    }
}
