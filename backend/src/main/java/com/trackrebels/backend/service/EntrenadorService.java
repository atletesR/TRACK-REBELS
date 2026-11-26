package com.trackrebels.backend.service;

import org.springframework.stereotype.Service;

import com.trackrebels.backend.entity.Entrenador;
import com.trackrebels.backend.repository.EntrenadorRepository;

/** Contiene las operaciones de negocio de los entrenadores. */
@Service
public class EntrenadorService extends ServicioCrud<Entrenador> {

    public EntrenadorService(EntrenadorRepository repositorio) {
        super(repositorio);
    }
}