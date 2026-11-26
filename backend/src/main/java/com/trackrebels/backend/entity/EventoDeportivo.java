package com.trackrebels.backend.entity;

import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;

/** Representa un evento deportivo publicado en la aplicación. */
@Entity
@Table(name = "eventos_deportivos")
public class EventoDeportivo extends EntidadBase {

    @NotBlank
    @Column(nullable = false)
    private String title;

    @NotBlank
    @Column(nullable = false)
    private String date;

    @NotBlank
    @Column(nullable = false)
    private String location;

    @NotBlank
    @Column(nullable = false, length = 2000)
    private String description;

    private String price;
    private String image;
    private Boolean isFeatured = false;
    private String featuredBadge;
    private Boolean isInscribed = false;
    private String attendeesCount;

    @ElementCollection
    @CollectionTable(name = "evento_avatares_asistentes", joinColumns = @JoinColumn(name = "evento_id"))
    @Column(name = "avatar")
    private List<String> attendeeAvatars = new ArrayList<>();

    private String spotsBadge;

    public EventoDeportivo() {
    }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDate() { return date; }
    public void setDate(String date) { this.date = date; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getPrice() { return price; }
    public void setPrice(String price) { this.price = price; }
    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }
    public Boolean getIsFeatured() { return isFeatured; }
    public void setIsFeatured(Boolean isFeatured) { this.isFeatured = isFeatured; }
    public String getFeaturedBadge() { return featuredBadge; }
    public void setFeaturedBadge(String featuredBadge) { this.featuredBadge = featuredBadge; }
    public Boolean getIsInscribed() { return isInscribed; }
    public void setIsInscribed(Boolean isInscribed) { this.isInscribed = isInscribed; }
    public String getAttendeesCount() { return attendeesCount; }
    public void setAttendeesCount(String attendeesCount) { this.attendeesCount = attendeesCount; }
    public List<String> getAttendeeAvatars() { return attendeeAvatars; }
    public void setAttendeeAvatars(List<String> attendeeAvatars) { this.attendeeAvatars = attendeeAvatars; }
    public String getSpotsBadge() { return spotsBadge; }
    public void setSpotsBadge(String spotsBadge) { this.spotsBadge = spotsBadge; }
}