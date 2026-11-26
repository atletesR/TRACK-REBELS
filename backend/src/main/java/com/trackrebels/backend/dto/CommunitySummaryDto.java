package com.trackrebels.backend.dto;

import java.time.LocalDateTime;

public record CommunitySummaryDto(
        String id,
        String name,
        String discipline,
        String description,
        String location,
        String level,
        String type,
        String visibility,
        String image,
        long memberCount,
        String membersCount,
        long postCount,
        LocalDateTime lastActivityAt,
        boolean isMember,
        boolean hasUnread,
        String membershipStatus,
        String membershipRole) {
}
