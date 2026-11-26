package com.trackrebels.backend.service;

import org.springframework.stereotype.Service;

import com.trackrebels.backend.entity.EventoDeportivo;
import com.trackrebels.backend.repository.EventoDeportivoRepository;

/** Contiene las operaciones de negocio de los eventos deportivos. */
@Service
public class EventoDeportivoService extends ServicioCrud<EventoDeportivo> {

    public EventoDeportivoService(EventoDeportivoRepository repositorio) {
        super(repositorio);
    }
}