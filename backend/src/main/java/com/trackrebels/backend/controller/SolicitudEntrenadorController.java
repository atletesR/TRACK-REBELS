package com.trackrebels.backend.controller;

import java.util.List;

import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import jakarta.validation.Valid;

import com.trackrebels.backend.dto.RechazarSolicitudEntrenadorRequest;
import com.trackrebels.backend.dto.SolicitudEntrenadorDto;
import com.trackrebels.backend.dto.SolicitudEntrenadorRequest;
import com.trackrebels.backend.service.SessionUserService;
import com.trackrebels.backend.service.SolicitudEntrenadorService;

@RestController
@RequestMapping("/api/coach-applications")
public class SolicitudEntrenadorController {

    private final SolicitudEntrenadorService applicationService;
    private final SessionUserService sessionUserService;

    public SolicitudEntrenadorController(
            SolicitudEntrenadorService applicationService,
            SessionUserService sessionUserService) {
        this.applicationService = applicationService;
        this.sessionUserService = sessionUserService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<SolicitudEntrenadorDto> submit(
            @Valid @RequestPart("application") SolicitudEntrenadorRequest request,
            @RequestPart("evidence") MultipartFile evidence,
            Authentication authentication) {
        SolicitudEntrenadorDto created = applicationService.submit(
                sessionUserService.requireUser(authentication), request, evidence);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/mine")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<SolicitudEntrenadorDto> mine(Authentication authentication) {
        SolicitudEntrenadorDto application = applicationService.findMine(
                sessionUserService.requireUser(authentication));
        return application == null
                ? ResponseEntity.noContent().build()
                : ResponseEntity.ok(application);
    }

    @GetMapping("/admin/pending")
    @PreAuthorize("@adminAuthorizationService.isAdmin(authentication)")
    public List<SolicitudEntrenadorDto> pending() {
        return applicationService.findPending();
    }

    @GetMapping("/admin/{id}/evidence")
    @PreAuthorize("@adminAuthorizationService.isAdmin(authentication)")
    public ResponseEntity<Resource> evidence(@PathVariable String id) {
        SolicitudEntrenadorService.EvidenceFile file = applicationService.loadEvidence(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(file.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.attachment().filename(file.fileName()).build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .cacheControl(CacheControl.noStore())
                .body(file.resource());
    }

    @PostMapping("/admin/{id}/approve")
    @PreAuthorize("@adminAuthorizationService.isAdmin(authentication)")
    public SolicitudEntrenadorDto approve(@PathVariable String id, Authentication authentication) {
        return applicationService.approve(id, sessionUserService.requireUser(authentication));
    }

    @PostMapping("/admin/{id}/reject")
    @PreAuthorize("@adminAuthorizationService.isAdmin(authentication)")
    public SolicitudEntrenadorDto reject(
            @PathVariable String id,
            @Valid @RequestBody RechazarSolicitudEntrenadorRequest request,
            Authentication authentication) {
        return applicationService.reject(
                id, sessionUserService.requireUser(authentication), request.reason());
    }
}
