package com.trackrebels.backend.service;

import org.springframework.stereotype.Service;

import com.trackrebels.backend.entity.Publicacion;
import com.trackrebels.backend.repository.PublicacionRepository;

/** Contiene las operaciones de negocio de las publicaciones. */
@Service
public class PublicacionService extends ServicioCrud<Publicacion> {

    public PublicacionService(PublicacionRepository repositorio) {
        super(repositorio);
    }
}