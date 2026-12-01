package com.trackrebels.backend.service;

import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.headerDoesNotExist;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

class SupabaseStorageClientTest {

    private static final String SUPABASE_URL = "https://project-ref.supabase.co";
    private static final String UPLOAD_URI = SUPABASE_URL
            + "/storage/v1/object/app-uploads/event-images/123e4567-e89b-12d3-a456-426614174000.png";

    @Test
    void sendsModernSecretKeyOnlyAsApiKey() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        SupabaseStorageClient client = new SupabaseStorageClient(
                SUPABASE_URL, "sb_secret_test-key", builder.build());
        server.expect(requestTo(UPLOAD_URI))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("apikey", "sb_secret_test-key"))
                .andExpect(headerDoesNotExist("Authorization"))
                .andRespond(withSuccess());

        client.save("app-uploads", "event-images/123e4567-e89b-12d3-a456-426614174000.png",
                new byte[] { 1 }, "image/png");

        server.verify();
    }

    @Test
    void keepsBearerAuthorizationForLegacyServiceRoleJwt() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        String legacyKey = "eyJlegacy-service-role";
        SupabaseStorageClient client = new SupabaseStorageClient(SUPABASE_URL, legacyKey, builder.build());
        server.expect(requestTo(UPLOAD_URI))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("apikey", legacyKey))
                .andExpect(header("Authorization", "Bearer " + legacyKey))
                .andRespond(withSuccess());

        client.save("app-uploads", "event-images/123e4567-e89b-12d3-a456-426614174000.png",
                new byte[] { 1 }, "image/png");

        server.verify();
    }
}
