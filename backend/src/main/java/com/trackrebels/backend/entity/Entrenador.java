package com.trackrebels.backend.entity;

import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonIgnore;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.PositiveOrZero;

/** Perfil público de un entrenador disponible en la plataforma. */
@Entity
@Table(name = "entrenadores")
public class Entrenador extends EntidadBase {

    @NotBlank
    @Column(nullable = false)
    private String name;

    @NotBlank
    @Column(nullable = false)
    private String specialty;

    @PositiveOrZero
    private Double rating;
    @PositiveOrZero
    private Integer experienceYears;
    private String image;
    @Column(unique = true)
    @JsonIgnore
    private String accountEmail;
    private Boolean isFeatured = false;
    private Boolean isVerified = false;

    @ElementCollection
    @CollectionTable(name = "entrenador_disciplinas", joinColumns = @JoinColumn(name = "entrenador_id"))
    @Column(name = "discipline")
    private List<String> disciplines = new ArrayList<>();

    @Column(length = 2000)
    private String bio;

    public Entrenador() {
    }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getSpecialty() { return specialty; }
    public void setSpecialty(String specialty) { this.specialty = specialty; }
    public Double getRating() { return rating; }
    public void setRating(Double rating) { this.rating = rating; }
    public Integer getExperienceYears() { return experienceYears; }
    public void setExperienceYears(Integer experienceYears) { this.experienceYears = experienceYears; }
    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }
    public String getAccountEmail() { return accountEmail; }
    public void setAccountEmail(String accountEmail) { this.accountEmail = accountEmail; }
    public Boolean getIsFeatured() { return isFeatured; }
    public void setIsFeatured(Boolean isFeatured) { this.isFeatured = isFeatured; }
    public Boolean getIsVerified() { return isVerified; }
    public void setIsVerified(Boolean isVerified) { this.isVerified = isVerified; }
    public List<String> getDisciplines() { return disciplines; }
    public void setDisciplines(List<String> disciplines) { this.disciplines = disciplines; }
    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }
}