package com.trackrebels.backend.controller;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.trackrebels.backend.entity.ObjetivoUsuario;
import com.trackrebels.backend.service.ObjetivoUsuarioService;
import com.trackrebels.backend.service.ServicioCrud;

/** Endpoints REST para administrar objetivos personales. */
@RestController
@RequestMapping("/api/objetivos")
public class ObjetivoUsuarioController extends ControladorCrud<ObjetivoUsuario> {

    private final ObjetivoUsuarioService servicio;

    public ObjetivoUsuarioController(ObjetivoUsuarioService servicio) {
        this.servicio = servicio;
    }

    @Override
    protected ServicioCrud<ObjetivoUsuario> obtenerServicio() {
        return servicio;
    }
}