package com.trackrebels.backend.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;

/** Grupo de deportistas organizado por disciplina. */
@Entity
@Table(name = "comunidades")
public class Comunidad extends EntidadBase {

    @NotBlank
    @Column(nullable = false)
    private String name;

    @NotBlank
    @Column(nullable = false)
    private String discipline;

    @Column(length = 1000)
    private String description;

    @Column(length = 160)
    private String location;

    @Column(length = 24)
    private String level;

    @Column(name = "community_type", length = 24)
    private String type;

    @Column(nullable = false, length = 16)
    private String visibility = "PUBLICA";

    @Column(name = "owner_id")
    private Long ownerId;

    private String membersCount;
    private String image;
    private Boolean isMember = false;
    private Boolean hasUnread = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    public Comunidad() {
    }

    @PrePersist
    protected void setCreationTime() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getDiscipline() { return discipline; }
    public void setDiscipline(String discipline) { this.discipline = discipline; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public String getLevel() { return level; }
    public void setLevel(String level) { this.level = level; }
    public String getType() { return type; }
    public void setType(String type) { this.type = type; }
    public String getVisibility() { return visibility; }
    public void setVisibility(String visibility) { this.visibility = visibility; }
    public Long getOwnerId() { return ownerId; }
    public void setOwnerId(Long ownerId) { this.ownerId = ownerId; }
    public String getMembersCount() { return membersCount; }
    public void setMembersCount(String membersCount) { this.membersCount = membersCount; }
    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }
    public Boolean getIsMember() { return isMember; }
    public void setIsMember(Boolean isMember) { this.isMember = isMember; }
    public Boolean getHasUnread() { return hasUnread; }
    public void setHasUnread(Boolean hasUnread) { this.hasUnread = hasUnread; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}