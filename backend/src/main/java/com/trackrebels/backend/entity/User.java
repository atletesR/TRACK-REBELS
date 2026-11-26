package com.trackrebels.backend.entity;

import java.time.LocalDateTime;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonProperty.Access;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

@Entity
@Table(name = "users", indexes = @Index(name = "ux_users_auth_user_id", columnList = "auth_user_id", unique = true))
public class User {

    // Identificador único del usuario en la base de datos.
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Nombre visible del usuario.
    @Column(nullable = false)
    private String name;

    // Correo electrónico único para identificar el usuario.
    @Column(nullable = false, unique = true)
    private String email;

    // Contraseña del usuario. Se marca como de solo escritura para no devolverla en JSON.
    @JsonProperty(access = Access.WRITE_ONLY)
    @Column
    private String password;

    @Column(name = "auth_user_id", length = 36)
    private String authUserId;

    // Rol del usuario dentro de la aplicación, por defecto es "USER".
    @Column(nullable = false)
    private String role = "USER";

    @Column(name = "coach_id")
    private String coachId;

    // Fecha de creación del registro. No se permite actualizar después de crear.
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt = LocalDateTime.now();

    // Constructor vacío requerido por JPA.
    public User() {
    }

    // Constructor útil para crear un usuario con sus datos principales.
    public User(String name, String email, String password, String role) {
        this.name = name;
        this.email = email;
        this.password = password;
        this.role = role;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getAuthUserId() {
        return authUserId;
    }

    public void setAuthUserId(String authUserId) {
        this.authUserId = authUserId;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getCoachId() {
        return coachId;
    }

    public void setCoachId(String coachId) {
        this.coachId = coachId;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
