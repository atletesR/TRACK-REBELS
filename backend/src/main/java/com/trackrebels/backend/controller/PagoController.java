package com.trackrebels.backend.controller;

import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.trackrebels.backend.service.MercadoPagoService;
import com.trackrebels.backend.service.SessionUserService;

@RestController
@RequestMapping("/api/payments")
public class PagoController {
    private final MercadoPagoService mercadoPagoService;
    private final SessionUserService sessionUserService;

    public PagoController(MercadoPagoService mercadoPagoService, SessionUserService sessionUserService) {
        this.mercadoPagoService = mercadoPagoService;
        this.sessionUserService = sessionUserService;
    }

    @PostMapping("/webhook")
    public ResponseEntity<Map<String, String>> webhook(
            @RequestParam Map<String, String> parameters,
            @RequestParam(name = "data.id", required = false) String dataId,
            @org.springframework.web.bind.annotation.RequestHeader(name = "x-signature", required = false) String signature,
            @org.springframework.web.bind.annotation.RequestHeader(name = "x-request-id", required = false) String requestId) {
        String paymentId = dataId == null ? parameters.get("id") : dataId;
        if (paymentId == null || paymentId.isBlank()) {
            return ResponseEntity.ok(Map.of("status", "ignored"));
        }
        mercadoPagoService.verifyAndApplyPayment(paymentId, signature, requestId);
        return ResponseEntity.ok(Map.of("status", "processed"));
    }

    @PostMapping("/return")
    public Map<String, String> verifyReturn(@RequestParam String paymentId, Authentication authentication) {
        var user = sessionUserService.requireUser(authentication);
        return Map.of("status", mercadoPagoService.verifyPaymentReturn(paymentId, user.getId()));
    }
}
