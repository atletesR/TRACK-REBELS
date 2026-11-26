package com.trackrebels.backend.dto;

import java.time.LocalDateTime;

public record CommunityJoinRequestDto(
        String id,
        String userName,
        String userRole,
        LocalDateTime requestedAt) {
}
