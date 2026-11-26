package com.trackrebels.backend.controller;

import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.trackrebels.backend.entity.User;
import com.trackrebels.backend.service.SessionUserService;

@RestController
@RequestMapping("/api/users")
public class UserController {

    // Servicio que contiene la lógica de negocio para usuarios.
    private final SessionUserService sessionUserService;

    public UserController(SessionUserService sessionUserService) {
        this.sessionUserService = sessionUserService;
    }

    @GetMapping
    public List<User> getCurrentUser(Authentication authentication) {
        return List.of(sessionUserService.requireUser(authentication));
    }
}
