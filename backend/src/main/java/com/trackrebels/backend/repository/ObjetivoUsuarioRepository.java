package com.trackrebels.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.trackrebels.backend.entity.ObjetivoUsuario;

/** Acceso a los objetivos de rendimiento de los usuarios. */
public interface ObjetivoUsuarioRepository extends JpaRepository<ObjetivoUsuario, String> {
}