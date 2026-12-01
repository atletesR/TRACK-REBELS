package com.trackrebels.backend.service;

import java.net.URI;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;
import org.springframework.web.util.UriComponentsBuilder;
import org.springframework.web.server.ResponseStatusException;

import com.fasterxml.jackson.annotation.JsonProperty;

@Component
public class SupabaseStorageClient {

    private final String supabaseUrl;
    private final String storageApiKey;
    private final RestClient restClient;

    @Autowired
    public SupabaseStorageClient(
            @Value("${supabase.auth.url:}") String supabaseUrl,
            @Value("${supabase.storage.api-key:}") String storageApiKey) {
        this(supabaseUrl, storageApiKey, RestClient.create());
    }

    SupabaseStorageClient(String supabaseUrl, String storageApiKey, RestClient restClient) {
        this.supabaseUrl = supabaseUrl;
        this.storageApiKey = storageApiKey;
        this.restClient = restClient;
    }

    public void save(String bucket, String path, byte[] contents, String contentType) {
        requireConfiguration(bucket);
        try {
            RestClient.RequestBodySpec request = restClient.post()
                    .uri(objectUri(bucket, path))
                    .header("apikey", storageApiKey);
            addLegacyAuthorization(request);
            request
                    .header("x-upsert", "false")
                    .contentType(MediaType.parseMediaType(contentType))
                    .body(contents)
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientResponseException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Supabase Storage no pudo guardar el archivo", exception);
        }
    }

    public Resource load(String bucket, String path) {
        requireConfiguration(bucket);
        try {
            RestClient.RequestBodySpec request = restClient.post()
                    .uri(signedUrlUri(bucket, path))
                    .header("apikey", storageApiKey);
            addLegacyAuthorization(request);
            SignedUrlResponse response = request
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(Map.of("expiresIn", 60))
                    .retrieve()
                    .body(SignedUrlResponse.class);
            if (response == null || response.signedUrl() == null || response.signedUrl().isBlank()) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                        "Supabase Storage no devolvió un enlace temporal para el archivo");
            }
            byte[] contents = restClient.get()
                    .uri(resolveSignedUrl(response.signedUrl()))
                    .retrieve()
                    .body(byte[].class);
            if (contents == null) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Archivo no encontrado");
            }
            return new ByteArrayResource(contents);
        } catch (RestClientResponseException exception) {
            if (exception.getStatusCode().value() == 404) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Archivo no encontrado");
            }
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY,
                    "Supabase Storage no pudo recuperar el archivo", exception);
        }
    }

    private URI objectUri(String bucket, String path) {
        return UriComponentsBuilder.fromUriString(supabaseUrl)
                .pathSegment("storage", "v1", "object", bucket)
                .path("/").path(path)
                .build().encode().toUri();
    }

    private URI signedUrlUri(String bucket, String path) {
        return UriComponentsBuilder.fromUriString(supabaseUrl)
                .pathSegment("storage", "v1", "object", "sign", bucket)
                .path("/").path(path)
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

    private void requireConfiguration(String bucket) {
        if (supabaseUrl.isBlank() || storageApiKey.isBlank() || bucket == null || bucket.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Configura Supabase Storage privado para los archivos");
        }
    }

    private void addLegacyAuthorization(RestClient.RequestBodySpec request) {
        if (!storageApiKey.startsWith("sb_secret_")) {
            request.header(HttpHeaders.AUTHORIZATION, "Bearer " + storageApiKey);
        }
    }

    private record SignedUrlResponse(@JsonProperty("signedURL") String signedUrl) {}
}
