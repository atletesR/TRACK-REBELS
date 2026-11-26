package com.trackrebels.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.trackrebels.backend.entity.RetoComunitario;

/** Acceso a los retos deportivos de las comunidades. */
public interface RetoComunitarioRepository extends JpaRepository<RetoComunitario, String> {
}