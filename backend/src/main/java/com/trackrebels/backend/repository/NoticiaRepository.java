package com.trackrebels.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.trackrebels.backend.entity.Noticia;

/** Acceso a las noticias publicadas. */
public interface NoticiaRepository extends JpaRepository<Noticia, String> {
}