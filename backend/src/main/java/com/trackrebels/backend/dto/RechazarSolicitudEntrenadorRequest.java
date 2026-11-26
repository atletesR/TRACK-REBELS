package com.trackrebels.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RechazarSolicitudEntrenadorRequest(
        @NotBlank @Size(max = 1000) String reason) {
}
