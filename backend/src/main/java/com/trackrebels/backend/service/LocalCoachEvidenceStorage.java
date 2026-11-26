package com.trackrebels.backend.service;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
@Profile("!supabase")
public class LocalCoachEvidenceStorage implements CoachEvidenceStorage {

    private final Path evidenceDirectory;

    public LocalCoachEvidenceStorage(@Value("${uploads.directory:uploads}") String uploadDirectory) {
        this.evidenceDirectory = Path.of(uploadDirectory).toAbsolutePath().normalize().resolve("coach-evidence");
    }

    @Override
    public void save(String path, byte[] contents, String contentType) {
        Path target = resolve(path);
        try {
            Files.createDirectories(evidenceDirectory);
            Files.write(target, contents);
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "No se pudo guardar el documento de acreditación", exception);
        }
    }

    @Override
    public Resource load(String path) {
        Path evidencePath = resolve(path);
        if (!Files.isRegularFile(evidencePath)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Documento de acreditación no encontrado");
        }
        try {
            return new UrlResource(evidencePath.toUri());
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR,
                    "No se pudo leer el documento de acreditación", exception);
        }
    }

    private Path resolve(String path) {
        Path resolved = evidenceDirectory.resolve(path).normalize();
        if (!resolved.startsWith(evidenceDirectory) || !path.matches("[0-9a-f-]{36}\\.(jpg|png|pdf)")) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Documento de acreditación no encontrado");
        }
        return resolved;
    }
}
