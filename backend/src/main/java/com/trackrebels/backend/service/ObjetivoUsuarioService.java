package com.trackrebels.backend.service;

import org.springframework.stereotype.Service;

import com.trackrebels.backend.entity.ObjetivoUsuario;
import com.trackrebels.backend.repository.ObjetivoUsuarioRepository;

/** Contiene las operaciones de negocio de los objetivos de usuario. */
@Service
public class ObjetivoUsuarioService extends ServicioCrud<ObjetivoUsuario> {

    public ObjetivoUsuarioService(ObjetivoUsuarioRepository repositorio) {
        super(repositorio);
    }
}