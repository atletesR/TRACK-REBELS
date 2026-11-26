package com.trackrebels.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;

/** Contenido editorial que aparece en la pantalla de inicio. */
@Entity
@Table(name = "noticias")
public class Noticia extends EntidadBase {

    @NotBlank
    @Column(nullable = false)
    private String title;

    @NotBlank
    @Column(nullable = false)
    private String subtitle;

    @NotBlank
    @Column(nullable = false)
    private String category;

    private String categoryColor;
    private String image;

    public Noticia() {
    }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getSubtitle() { return subtitle; }
    public void setSubtitle(String subtitle) { this.subtitle = subtitle; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getCategoryColor() { return categoryColor; }
    public void setCategoryColor(String categoryColor) { this.categoryColor = categoryColor; }
    public String getImage() { return image; }
    public void setImage(String image) { this.image = image; }
}