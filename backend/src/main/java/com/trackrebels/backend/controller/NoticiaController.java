package com.trackrebels.backend.controller;

import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.trackrebels.backend.entity.Noticia;
import com.trackrebels.backend.service.NoticiaService;
import com.trackrebels.backend.service.ServicioCrud;

/** Endpoints REST para administrar noticias. */
@RestController
@RequestMapping("/api/noticias")
public class NoticiaController extends AdminControladorCrud<Noticia> {

    private final NoticiaService servicio;

    public NoticiaController(NoticiaService servicio) {
        this.servicio = servicio;
    }

    @Override
    protected ServicioCrud<Noticia> obtenerServicio() {
        return servicio;
    }
}