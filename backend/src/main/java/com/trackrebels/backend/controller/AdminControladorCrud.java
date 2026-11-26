package com.trackrebels.backend.controller;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.trackrebels.backend.entity.EntidadBase;

/** Requiere el rol interno de administrador para modificar recursos. */
public abstract class AdminControladorCrud<T extends EntidadBase> extends ControladorCrud<T> {

    @Override
    @PostMapping
    @PreAuthorize("@adminAuthorizationService.isAdmin(authentication)")
    public ResponseEntity<T> crear(@Valid @RequestBody T entidad) {
        T creada = obtenerServicio().crear(entidad);
        return ResponseEntity.status(HttpStatus.CREATED).body(creada);
    }

    @Override
    @PutMapping("/{id}")
    @PreAuthorize("@adminAuthorizationService.isAdmin(authentication)")
    public ResponseEntity<T> actualizar(@PathVariable String id, @Valid @RequestBody T entidad) {
        return obtenerServicio().actualizar(id, entidad)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @Override
    @DeleteMapping("/{id}")
    @PreAuthorize("@adminAuthorizationService.isAdmin(authentication)")
    public ResponseEntity<Void> eliminar(@PathVariable String id) {
        return obtenerServicio().eliminar(id)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }
}
