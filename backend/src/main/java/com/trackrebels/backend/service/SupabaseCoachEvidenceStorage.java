package com.trackrebels.backend.service;

import java.net.URI;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.util.UriComponentsBuilder;

import com.fasterxml.jackson.annotation.JsonProperty;

@Service
@Profile("supabase")
public class SupabaseCoachEvidenceStorage implements CoachEvidenceStorage {

    private final String supabaseUrl;
    private final String serviceKey;
    private final String bucket;
    private final RestClient restClient;

    public SupabaseCoachEvidenceStorage(
            @Value("${supabase.auth.url:}") String supabaseUrl,
            @Value("${supabase.storage.service-key:}") String serviceKey,
            @Value("${supabase.storage.bucket:coach-evidence}") String bucket) {
        this.supabaseUrl = supabaseUrl;
        this.serviceKey = serviceKey;
        this.bucket = bucket;
        this.restClient = RestClient.create();
    }

    @Override
    public void save(String path, byte[] contents, String contentType) {
        requireConfiguration();
        try {
            restClient.post()
                    .uri(objectUri(path))
                    .header("apikey", serviceKey)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + serviceKey)
                    .header("x-upsert", "false")
                    .contentType(MediaType.parseMediaType(contentType))
                    .body(contents)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientResponseException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Supabase Storage no pudo guardar el documento de acreditación", exception);
        }
    }

    @Override
    public Resource load(String path) {
        requireConfiguration();
        try {
            SignedUrlResponse signedUrlResponse = restClient.post()
                    .uri(signedUrlUri(path))
                    .header("apikey", serviceKey)
                    .header(HttpHeaders.AUTHORIZATION, "Bearer " + serviceKey)
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("expiresIn", 60))
                    .retrieve()
                    .body(SignedUrlResponse.class);
            if (signedUrlResponse == null || signedUrlResponse.signedUrl() == null
                    || signedUrlResponse.signedUrl().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "Supabase Storage no devolvió un enlace temporal para el documento");
            }
            byte[] contents = restClient.get()
                    .uri(resolveSignedUrl(signedUrlResponse.signedUrl()))
                    .retrieve()
                    .body(byte[].class);
            if (contents == null) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Documento de acreditación no encontrado");
            }
            return new ByteArrayResource(contents);
        } catch (RestClientResponseException exception) {
            if (exception.getStatusCode().value() == 404) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND,
                        "Documento de acreditación no encontrado");
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Supabase Storage no pudo recuperar el documento de acreditación", exception);
        }
    }

    private URI objectUri(String path) {
        if (!path.matches("[0-9a-f-]{36}\\.(jpg|png|pdf)")) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Documento de acreditación no encontrado");
        }
        return UriComponentsBuilder.fromUriString(supabaseUrl)
                .pathSegment("storage", "v1", "object", bucket, path)
                .build().encode().toUri();
    }

    private URI signedUrlUri(String path) {
        if (!path.matches("[0-9a-f-]{36}\\.(jpg|png|pdf)")) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Documento de acreditación no encontrado");
        }
        return UriComponentsBuilder.fromUriString(supabaseUrl)
                .pathSegment("storage", "v1", "object", "sign", bucket, path)
                .build().encode().toUri();
    }

    private URI resolveSignedUrl(String signedUrl) {
        URI uri = URI.create(signedUrl);
        if (uri.isAbsolute()) {
            return uri;
        }
        String baseUrl = supabaseUrl.replaceAll("/+$", "");
        if (signedUrl.startsWith("/storage/v1/")) {
            return URI.create(baseUrl + signedUrl);
        }
        String storageBaseUrl = baseUrl + "/storage/v1";
        return URI.create(storageBaseUrl + (signedUrl.startsWith("/") ? signedUrl : "/" + signedUrl));
    }

    private void requireConfiguration() {
        if (supabaseUrl.isBlank() || serviceKey.isBlank() || bucket.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Configura Supabase Storage privado para los documentos de acreditación");
        }
    }

    private record SignedUrlResponse(@JsonProperty("signedURL") String signedUrl) {}
}
