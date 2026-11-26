package com.trackrebels.backend.repository;

import java.time.LocalDateTime;

public interface CommunitySummaryProjection {
    String getId();
    String getName();
    String getDiscipline();
    String getDescription();
    String getLocation();
    String getLevel();
    String getCommunityType();
    String getVisibility();
    String getImage();
    Long getMemberCount();
    Long getPostCount();
    LocalDateTime getLastActivityAt();
    Boolean getHasUnread();
}
