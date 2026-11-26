package com.trackrebels.backend.dto;

public record CommunityMembershipResult(
        String communityId,
        String status,
        boolean isMember,
        long memberCount) {
}
