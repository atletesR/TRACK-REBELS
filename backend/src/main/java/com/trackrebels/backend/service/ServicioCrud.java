package com.trackrebels.backend.service;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.transaction.annotation.Transactional;

import com.trackrebels.backend.entity.EntidadBase;

/** Reúne las operaciones de persistencia compartidas por los catálogos. */
public abstract class ServicioCrud<T extends EntidadBase> {

    private final JpaRepository<T, String> repositorio;

    protected ServicioCrud(JpaRepository<T, String> repositorio) {
        this.repositorio = repositorio;
    }

    @Transactional(readOnly = true)
    public List<T> listar() {
        return repositorio.findAll();
    }

    @Transactional(readOnly = true)
    public Optional<T> buscarPorId(String id) {
        return repositorio.findById(id);
    }

    public T crear(T entidad) {
        return repositorio.save(entidad);
    }

    public Optional<T> actualizar(String id, T entidad) {
        if (!repositorio.existsById(id)) {
            return Optional.empty();
        }

        entidad.setId(id);
        return Optional.of(repositorio.save(entidad));
    }

    public boolean eliminar(String id) {
        if (!repositorio.existsById(id)) {
            return false;
        }

        repositorio.deleteById(id);
        return true;
    }
}