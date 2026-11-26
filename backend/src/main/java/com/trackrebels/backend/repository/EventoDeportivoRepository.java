package com.trackrebels.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.trackrebels.backend.entity.EventoDeportivo;

/** Acceso a los eventos deportivos guardados en la base de datos. */
public interface EventoDeportivoRepository extends JpaRepository<EventoDeportivo, String> {
}