package com.trackrebels.backend.service;

import org.springframework.stereotype.Service;

import com.trackrebels.backend.entity.Noticia;
import com.trackrebels.backend.repository.NoticiaRepository;

/** Contiene las operaciones de negocio de las noticias. */
@Service
public class NoticiaService extends ServicioCrud<Noticia> {

    public NoticiaService(NoticiaRepository repositorio) {
        super(repositorio);
    }
}