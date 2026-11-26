package com.trackrebels.backend.service;

import org.springframework.stereotype.Service;

import com.trackrebels.backend.entity.RetoComunitario;
import com.trackrebels.backend.repository.RetoComunitarioRepository;

/** Contiene las operaciones de negocio de los retos comunitarios. */
@Service
public class RetoComunitarioService extends ServicioCrud<RetoComunitario> {

    public RetoComunitarioService(RetoComunitarioRepository repositorio) {
        super(repositorio);
    }
}