package com.trackrebels.backend.service;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.nio.file.Path;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class LocalAppFileStorageTest {

    @TempDir
    Path temporaryDirectory;

    @Test
    void storesAndLoadsApplicationFilesUnderTheirScopedPath() throws Exception {
        byte[] contents = { 1, 2, 3 };
        LocalAppFileStorage storage = new LocalAppFileStorage(temporaryDirectory.toString());

        storage.save("course-attachments/123e4567-e89b-12d3-a456-426614174000.mp4", contents, "video/mp4");
        Resource loaded = storage.load("course-attachments/123e4567-e89b-12d3-a456-426614174000.mp4");

        assertArrayEquals(contents, loaded.getContentAsByteArray());
    }

    @Test
    void rejectsPathsOutsideTheApplicationUploadNamespaces() {
        LocalAppFileStorage storage = new LocalAppFileStorage(temporaryDirectory.toString());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class, () -> storage.load("../private.txt"));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
    }
}
