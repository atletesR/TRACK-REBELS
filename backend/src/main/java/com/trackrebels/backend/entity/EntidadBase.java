package com.trackrebels.backend.entity;

import java.util.UUID;

import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;
import jakarta.persistence.PrePersist;

/** Clase base que asigna un identificador a las entidades del catálogo. */
@MappedSuperclass
public abstract class EntidadBase {

    @Id
    private String id;

    // Asigna un identificador cuando el cliente no proporciona uno.
    @PrePersist
    protected void asignarIdentificador() {
        if (id == null || id.isBlank()) {
            id = UUID.randomUUID().toString();
        }
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }
}