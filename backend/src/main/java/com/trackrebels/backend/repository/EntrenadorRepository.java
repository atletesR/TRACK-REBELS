package com.trackrebels.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.trackrebels.backend.entity.Entrenador;

/** Acceso a los perfiles de entrenadores. */
public interface EntrenadorRepository extends JpaRepository<Entrenador, String> {
    java.util.Optional<Entrenador> findByAccountEmailIgnoreCase(String accountEmail);
}