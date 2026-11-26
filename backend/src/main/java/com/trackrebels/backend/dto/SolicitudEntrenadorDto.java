package com.trackrebels.backend.dto;

import java.time.LocalDateTime;
import java.util.List;

public record SolicitudEntrenadorDto(
        String id,
        Long applicantId,
        String name,
        String email,
        String specialty,
        Integer experienceYears,
        List<String> disciplines,
        String bio,
        String evidenceFileName,
        String evidenceContentType,
        String status,
        LocalDateTime submittedAt,
        LocalDateTime reviewedAt,
        String reviewNote) {
}
