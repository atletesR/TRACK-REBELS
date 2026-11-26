package com.trackrebels.backend.controller;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.trackrebels.backend.entity.RetoComunitario;
import com.trackrebels.backend.service.RetoComunitarioService;
import com.trackrebels.backend.service.ServicioCrud;

/** Endpoints REST para administrar retos comunitarios. */
@RestController
@RequestMapping("/api/retos")
public class RetoComunitarioController extends ControladorCrud<RetoComunitario> {

    private final RetoComunitarioService servicio;

    public RetoComunitarioController(RetoComunitarioService servicio) {
        this.servicio = servicio;
    }

    @Override
    protected ServicioCrud<RetoComunitario> obtenerServicio() {
        return servicio;
    }
}