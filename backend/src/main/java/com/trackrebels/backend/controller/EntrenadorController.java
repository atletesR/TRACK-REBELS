package com.trackrebels.backend.controller;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.trackrebels.backend.entity.Entrenador;
import com.trackrebels.backend.service.EntrenadorService;
import com.trackrebels.backend.service.ServicioCrud;

/** Endpoints REST para administrar los perfiles de entrenadores. */
@RestController
@RequestMapping("/api/entrenadores")
public class EntrenadorController extends ControladorCrud<Entrenador> {

    private final EntrenadorService servicio;

    public EntrenadorController(EntrenadorService servicio) {
        this.servicio = servicio;
    }

    @Override
    protected ServicioCrud<Entrenador> obtenerServicio() {
        return servicio;
    }
}