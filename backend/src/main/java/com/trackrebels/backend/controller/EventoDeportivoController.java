package com.trackrebels.backend.controller;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.trackrebels.backend.entity.EventoDeportivo;
import com.trackrebels.backend.service.EventoDeportivoService;
import com.trackrebels.backend.service.ServicioCrud;

/** Endpoints REST para administrar eventos deportivos. */
@RestController
@RequestMapping("/api/eventos")
public class EventoDeportivoController extends AdminControladorCrud<EventoDeportivo> {

    private static final long MAX_IMAGE_BYTES = 10L * 1024 * 1024;
    private static final Pattern STORED_IMAGE_NAME = Pattern.compile(
            "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpg|png|gif|webp)");

    private final EventoDeportivoService servicio;
    private final Path eventImageDirectory;

    public EventoDeportivoController(EventoDeportivoService servicio,
            @Value("${uploads.directory:uploads}") String uploadDirectory) {
        this.servicio = servicio;
        this.eventImageDirectory = Path.of(uploadDirectory).toAbsolutePath().normalize().resolve("event-images");
    }

    @Override
    protected ServicioCrud<EventoDeportivo> obtenerServicio() {
        return servicio;
    }

    @PostMapping(value = "/imagenes", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("@adminAuthorizationService.isAdmin(authentication)")
    public Map<String, String> uploadEventImage(@RequestPart("file") MultipartFile file) {
        if (file.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecciona una imagen");
        }
        if (file.getSize() > MAX_IMAGE_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "La imagen debe pesar hasta 10 MB");
        }

        String extension = validatedImageExtension(file);
        String fileName = UUID.randomUUID() + "." + extension;
        try {
            Files.createDirectories(eventImageDirectory);
            try (InputStream input = file.getInputStream()) {
                Files.copy(input, eventImageDirectory.resolve(fileName));
            }
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "No se pudo guardar la imagen");
        }
        return Map.of("url", "/api/eventos/imagenes/" + fileName);
    }

    @GetMapping("/imagenes/{fileName}")
    public ResponseEntity<Resource> getEventImage(@PathVariable String fileName) {
        if (!STORED_IMAGE_NAME.matcher(fileName).matches()) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Imagen no encontrada");
        }
        Path imagePath = eventImageDirectory.resolve(fileName).normalize();
        if (!imagePath.startsWith(eventImageDirectory) || !Files.isRegularFile(imagePath)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Imagen no encontrada");
        }

        String mediaType = switch (fileName.substring(fileName.lastIndexOf('.') + 1)) {
            case "jpg" -> "image/jpeg";
            case "png" -> "image/png";
            case "gif" -> "image/gif";
            case "webp" -> "image/webp";
            default -> throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Imagen no encontrada");
        };
        try {
            Resource resource = new UrlResource(imagePath.toUri());
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(mediaType))
                    .header("X-Content-Type-Options", "nosniff")
                    .cacheControl(CacheControl.maxAge(365, TimeUnit.DAYS).cachePublic().immutable())
                    .body(resource);
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "No se pudo leer la imagen");
        }
    }

    private static String validatedImageExtension(MultipartFile file) {
        String contentType = file.getContentType();
        String extension = switch (contentType == null ? "" : contentType.toLowerCase(Locale.ROOT)) {
            case "image/jpeg" -> "jpg";
            case "image/png" -> "png";
            case "image/gif" -> "gif";
            case "image/webp" -> "webp";
            default -> throw new ResponseStatusException(
                    HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Usa una imagen JPG, PNG, GIF o WEBP");
        };
        try (InputStream input = file.getInputStream()) {
            byte[] signature = input.readNBytes(12);
            if (!matchesSignature(extension, signature)) {
                throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "El archivo no es una imagen válida");
            }
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No se pudo leer la imagen");
        }
        return extension;
    }

    private static boolean matchesSignature(String extension, byte[] signature) {
        return switch (extension) {
            case "jpg" -> signature.length >= 3
                    && (signature[0] & 0xff) == 0xff && (signature[1] & 0xff) == 0xd8
                    && (signature[2] & 0xff) == 0xff;
            case "png" -> signature.length >= 8
                    && signature[0] == (byte) 0x89 && signature[1] == 0x50
                    && signature[2] == 0x4e && signature[3] == 0x47
                    && signature[4] == 0x0d && signature[5] == 0x0a
                    && signature[6] == 0x1a && signature[7] == 0x0a;
            case "gif" -> signature.length >= 6
                    && signature[0] == 'G' && signature[1] == 'I' && signature[2] == 'F'
                    && signature[3] == '8' && (signature[4] == '7' || signature[4] == '9')
                    && signature[5] == 'a';
            case "webp" -> signature.length >= 12
                    && signature[0] == 'R' && signature[1] == 'I' && signature[2] == 'F'
                    && signature[3] == 'F' && signature[8] == 'W' && signature[9] == 'E'
                    && signature[10] == 'B' && signature[11] == 'P';
            default -> false;
        };
    }
}