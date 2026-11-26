package com.trackrebels.backend.config;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.web.cors.CorsConfiguration;

class WebConfigTest {

    @Test
    void allowsOnlyTheConfiguredFrontendOriginInAdditionToLocalDevelopment() {
        CorsConfiguration cors = new WebConfig().corsConfigurationSource("https://track-rebels.vercel.app/")
                .getCorsConfiguration(new MockHttpServletRequest());

        assertThat(cors.checkOrigin("https://track-rebels.vercel.app"))
                .isEqualTo("https://track-rebels.vercel.app");
        assertThat(cors.checkOrigin("https://attacker.example")).isNull();
        assertThat(cors.checkOrigin("http://localhost:5173")).isEqualTo("http://localhost:5173");
    }
}
