package com.trackrebels.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;

/** Representa un reto deportivo creado por una comunidad o entrenador. */
@Entity
@Table(name = "retos_comunitarios")
public class RetoComunitario extends EntidadBase {

    @NotBlank
    @Column(nullable = false)
    private String title;

    @NotBlank
    @Column(nullable = false)
    private String organizer;

    @NotBlank
    @Column(nullable = false)
    private String level;

    @PositiveOrZero
    private Integer currentProgress;
    @PositiveOrZero
    private Integer maxProgress;
    private String unit;
    private String reward;
    @PositiveOrZero
    private Integer activeParticipants;
    private Boolean isAccepted = false;
    private String avatar;
    private Boolean isCustomLogo = false;

    public RetoComunitario() {
    }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getOrganizer() { return organizer; }
    public void setOrganizer(String organizer) { this.organizer = organizer; }
    public String getLevel() { return level; }
    public void setLevel(String level) { this.level = level; }
    public Integer getCurrentProgress() { return currentProgress; }
    public void setCurrentProgress(Integer currentProgress) { this.currentProgress = currentProgress; }
    public Integer getMaxProgress() { return maxProgress; }
    public void setMaxProgress(Integer maxProgress) { this.maxProgress = maxProgress; }
    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }
    public String getReward() { return reward; }
    public void setReward(String reward) { this.reward = reward; }
    public Integer getActiveParticipants() { return activeParticipants; }
    public void setActiveParticipants(Integer activeParticipants) { this.activeParticipants = activeParticipants; }
    public Boolean getIsAccepted() { return isAccepted; }
    public void setIsAccepted(Boolean isAccepted) { this.isAccepted = isAccepted; }
    public String getAvatar() { return avatar; }
    public void setAvatar(String avatar) { this.avatar = avatar; }
    public Boolean getIsCustomLogo() { return isCustomLogo; }
    public void setIsCustomLogo(Boolean isCustomLogo) { this.isCustomLogo = isCustomLogo; }
}