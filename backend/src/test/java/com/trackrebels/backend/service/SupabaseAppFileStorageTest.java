package com.trackrebels.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.junit.jupiter.api.Test;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

class SupabaseAppFileStorageTest {

    @Test
    void storesApplicationFilesInTheConfiguredBucket() {
        SupabaseStorageClient client = mock(SupabaseStorageClient.class);
        SupabaseAppFileStorage storage = new SupabaseAppFileStorage(client, "private-uploads");
        byte[] contents = { 1, 2, 3 };
        String path = "event-images/123e4567-e89b-12d3-a456-426614174000.png";

        storage.save(path, contents, "image/png");

        verify(client).save("private-uploads", path, contents, "image/png");
    }

    @Test
    void rejectsPathsOutsideTheApplicationUploadNamespaces() {
        SupabaseStorageClient client = mock(SupabaseStorageClient.class);
        SupabaseAppFileStorage storage = new SupabaseAppFileStorage(client, "private-uploads");

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class, () -> storage.load("../private.txt"));

        assertEquals(HttpStatus.NOT_FOUND, exception.getStatusCode());
    }

    @Test
    void loadsApplicationFilesFromTheConfiguredBucket() {
        SupabaseStorageClient client = mock(SupabaseStorageClient.class);
        SupabaseAppFileStorage storage = new SupabaseAppFileStorage(client, "private-uploads");
        String path = "course-attachments/123e4567-e89b-12d3-a456-426614174000.mp4";
        ByteArrayResource expected = new ByteArrayResource(new byte[] { 1 });
        when(client.load("private-uploads", path)).thenReturn(expected);

        org.springframework.core.io.Resource actual = storage.load(path);

        assertEquals(expected, actual);
    }
}
