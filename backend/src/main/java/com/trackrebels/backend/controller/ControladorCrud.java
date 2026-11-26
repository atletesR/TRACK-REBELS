package com.trackrebels.backend.controller;

import java.util.List;

import jakarta.validation.Valid;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;

import com.trackrebels.backend.entity.EntidadBase;
import com.trackrebels.backend.service.ServicioCrud;

/** Expone operaciones REST comunes para los recursos del catálogo. */
public abstract class ControladorCrud<T extends EntidadBase> {

    protected abstract ServicioCrud<T> obtenerServicio();

    @GetMapping
    public List<T> listar() {
        return obtenerServicio().listar();
    }

    @GetMapping("/{id}")
    public ResponseEntity<T> buscarPorId(@PathVariable String id) {
        return obtenerServicio().buscarPorId(id)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<T> crear(@Valid @RequestBody T entidad) {
        T creada = obtenerServicio().crear(entidad);
        return ResponseEntity.status(HttpStatus.CREATED).body(creada);
    }

    @PutMapping("/{id}")
    public ResponseEntity<T> actualizar(@PathVariable String id, @Valid @RequestBody T entidad) {
        return obtenerServicio().actualizar(id, entidad)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> eliminar(@PathVariable String id) {
        return obtenerServicio().eliminar(id)
                ? ResponseEntity.noContent().build()
                : ResponseEntity.notFound().build();
    }
}