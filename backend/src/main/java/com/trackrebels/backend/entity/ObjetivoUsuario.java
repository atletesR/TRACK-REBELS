package com.trackrebels.backend.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;

/** Meta de rendimiento asociada a un usuario. */
@Entity
@Table(name = "objetivos_usuario")
public class ObjetivoUsuario extends EntidadBase {

    @NotBlank
    @Column(nullable = false)
    private String title;

    @NotBlank
    @Column(nullable = false)
    private String category;

    @Min(0)
    @Max(100)
    @Column(nullable = false)
    private Integer percentage = 0;

    @NotBlank
    @Column(nullable = false)
    private String color;

    @Column(name = "user_id")
    private Long userId;

    public ObjetivoUsuario() {
    }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public Integer getPercentage() { return percentage; }
    public void setPercentage(Integer percentage) { this.percentage = percentage; }
    public String getColor() { return color; }
    public void setColor(String color) { this.color = color; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
}