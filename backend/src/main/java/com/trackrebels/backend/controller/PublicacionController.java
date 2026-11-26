package com.trackrebels.backend.controller;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.trackrebels.backend.entity.Publicacion;
import com.trackrebels.backend.service.PublicacionService;
import com.trackrebels.backend.service.ServicioCrud;

/** Endpoints REST para administrar publicaciones de la comunidad. */
@RestController
@RequestMapping("/api/publicaciones")
public class PublicacionController extends AdminControladorCrud<Publicacion> {

    private final PublicacionService servicio;

    public PublicacionController(PublicacionService servicio) {
        this.servicio = servicio;
    }

    @Override
    protected ServicioCrud<Publicacion> obtenerServicio() {
        return servicio;
    }
}