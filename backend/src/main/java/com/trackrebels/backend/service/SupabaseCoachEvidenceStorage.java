package com.trackrebels.backend.service;

import org.springframework.context.annotation.Profile;
import org.springframework.core.io.Resource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
@Profile("supabase")
public class SupabaseCoachEvidenceStorage implements CoachEvidenceStorage {

    private static final String VALID_PATH = "[0-9a-f-]{36}\\.(jpg|png|pdf)";

    private final SupabaseStorageClient storageClient;
    private final String bucket;

    public SupabaseCoachEvidenceStorage(
            SupabaseStorageClient storageClient,
            @Value("${supabase.storage.bucket:coach-evidence}") String bucket) {
        this.storageClient = storageClient;
        this.bucket = bucket;
    }

    @Override
    public void save(String path, byte[] contents, String contentType) {
        requireValidPath(path);
        storageClient.save(bucket, path, contents, contentType);
    }

    @Override
    public Resource load(String path) {
        requireValidPath(path);
        return storageClient.load(bucket, path);
    }

    private static void requireValidPath(String path) {
        if (path == null || !path.matches(VALID_PATH)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Documento de acreditación no encontrado");
        }
    }
}
