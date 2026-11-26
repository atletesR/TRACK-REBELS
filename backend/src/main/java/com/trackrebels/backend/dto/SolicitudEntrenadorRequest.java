package com.trackrebels.backend.dto;

import java.util.List;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

public record SolicitudEntrenadorRequest(
        @NotBlank @Size(max = 120) String specialty,
        @Min(0) @Max(60) Integer experienceYears,
        @NotEmpty @Size(max = 8) List<@NotBlank @Size(max = 60) String> disciplines,
        @Size(max = 2000) String bio) {
}
