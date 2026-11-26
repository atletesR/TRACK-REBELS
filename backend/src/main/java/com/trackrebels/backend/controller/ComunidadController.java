package com.trackrebels.backend.controller;

import java.util.List;

import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import jakarta.validation.Valid;

import com.trackrebels.backend.dto.CommunityJoinRequestDto;
import com.trackrebels.backend.dto.CommunityMembershipResult;
import com.trackrebels.backend.dto.CommunitySummaryDto;
import com.trackrebels.backend.entity.Comunidad;
import com.trackrebels.backend.service.ComunidadService;
import com.trackrebels.backend.service.SessionUserService;
import com.trackrebels.backend.service.ServicioCrud;

/** Endpoints REST para administrar comunidades deportivas. */
@RestController
@RequestMapping("/api/comunidades")
public class ComunidadController extends ControladorCrud<Comunidad> {

    private final ComunidadService servicio;
    private final SessionUserService sessionUserService;

    public ComunidadController(ComunidadService servicio, SessionUserService sessionUserService) {
        this.servicio = servicio;
        this.sessionUserService = sessionUserService;
    }

    @Override
    protected ServicioCrud<Comunidad> obtenerServicio() {
        return servicio;
    }

    @PostMapping("/admin")
    @PreAuthorize("@adminAuthorizationService.isAdmin(authentication)")
    public ResponseEntity<Comunidad> crearComoAdministrador(@Valid @RequestBody Comunidad entidad) {
        return ResponseEntity.status(HttpStatus.CREATED).body(servicio.createCommunityAsAdmin(entidad));
    }

    @PutMapping("/admin/{id}")
    @PreAuthorize("@adminAuthorizationService.isAdmin(authentication)")
    public ResponseEntity<Comunidad> actualizarComoAdministrador(
            @PathVariable String id,
            @Valid @RequestBody Comunidad entidad) {
        return ResponseEntity.ok(servicio.updateCommunityAsAdmin(id, entidad));
    }

    @DeleteMapping("/admin/{id}")
    @PreAuthorize("@adminAuthorizationService.isAdmin(authentication)")
    public ResponseEntity<Void> eliminarComoAdministrador(@PathVariable String id) {
        servicio.deleteCommunityAsAdmin(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/explorar")
    public Page<CommunitySummaryDto> explorar(
            Authentication authentication,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String discipline,
            @RequestParam(required = false) String location,
            @RequestParam(required = false) String level,
            @RequestParam(required = false) String type,
            @RequestParam(defaultValue = "POPULAR") String sort,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "false") boolean mineOnly,
            @RequestParam(defaultValue = "false") boolean excludeJoined) {
        return servicio.search(
                search,
                discipline,
                location,
                level,
                type,
                sort,
                page,
                size,
                mineOnly,
                excludeJoined,
                sessionUserService.optionalUser(authentication).orElse(null));
    }

    @Override
    @PostMapping
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Comunidad> crear(@Valid @RequestBody Comunidad entidad) {
        Comunidad created = servicio.createCommunity(entidad, authenticatedUser());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @Override
    @org.springframework.web.bind.annotation.PutMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Comunidad> actualizar(
            @PathVariable String id,
            @Valid @RequestBody Comunidad entidad) {
        return ResponseEntity.ok(servicio.updateCommunity(id, entidad, authenticatedUser()));
    }

    @Override
    @DeleteMapping("/{id}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Void> eliminar(@PathVariable String id) {
        servicio.deleteCommunity(id, authenticatedUser());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/membership")
    @PreAuthorize("isAuthenticated()")
    public CommunityMembershipResult join(@PathVariable String id) {
        return servicio.join(id, authenticatedUser());
    }

    @DeleteMapping("/{id}/membership")
    @PreAuthorize("isAuthenticated()")
    public CommunityMembershipResult leave(@PathVariable String id) {
        return servicio.leave(id, authenticatedUser());
    }

    @GetMapping("/{id}/requests")
    @PreAuthorize("isAuthenticated()")
    public List<CommunityJoinRequestDto> pendingRequests(@PathVariable String id) {
        return servicio.pendingRequests(id, authenticatedUser());
    }

    @PostMapping("/{id}/requests/{requestId}/approve")
    @PreAuthorize("isAuthenticated()")
    public CommunityMembershipResult approveRequest(
            @PathVariable String id,
            @PathVariable String requestId) {
        return servicio.approveRequest(id, requestId, authenticatedUser());
    }

    @DeleteMapping("/{id}/requests/{requestId}")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Void> rejectRequest(
            @PathVariable String id,
            @PathVariable String requestId) {
        servicio.rejectRequest(id, requestId, authenticatedUser());
        return ResponseEntity.noContent().build();
    }

    private com.trackrebels.backend.entity.User authenticatedUser() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return sessionUserService.requireUser(authentication);
    }
}