package com.trackrebels.backend.controller;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;

import java.nio.file.Files;
import java.nio.file.Path;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.http.HttpStatus;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.trackrebels.backend.service.EventoDeportivoService;
import com.trackrebels.backend.service.LocalAppFileStorage;

class EventoDeportivoControllerTest {

    @TempDir
    Path temporaryDirectory;

    @Test
    void storesValidImageWithGeneratedNameAndReturnsImageUrl() throws Exception {
        byte[] imageBytes = {
                (byte) 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a
        };
        MockMultipartFile file = new MockMultipartFile("file", "event.png", "image/png", imageBytes);
        EventoDeportivoController controller = controller();

        String imageUrl = controller.uploadEventImage(file).get("url");

        assertEquals("/api/eventos/imagenes/" + imageUrl.substring(imageUrl.lastIndexOf('/') + 1), imageUrl);
        Path savedImage = temporaryDirectory.resolve("event-images")
                .resolve(imageUrl.substring(imageUrl.lastIndexOf('/') + 1));
        assertArrayEquals(imageBytes, Files.readAllBytes(savedImage));
    }

    @Test
    void rejectsFilesWhoseContentsDoNotMatchTheirImageType() {
        MockMultipartFile file = new MockMultipartFile("file", "event.png", "image/png", new byte[] { 1, 2, 3 });

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class, () -> controller().uploadEventImage(file));

        assertEquals(HttpStatus.UNSUPPORTED_MEDIA_TYPE, exception.getStatusCode());
    }

    private EventoDeportivoController controller() {
        return new EventoDeportivoController(
                mock(EventoDeportivoService.class), new LocalAppFileStorage(temporaryDirectory.toString()));
    }
}
