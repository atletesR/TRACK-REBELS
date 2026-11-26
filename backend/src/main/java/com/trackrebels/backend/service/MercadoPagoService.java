package com.trackrebels.backend.service;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.LinkedHashMap;
import java.util.HexFormat;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import tools.jackson.databind.JsonNode;
import com.trackrebels.backend.entity.InscripcionCurso;
import com.trackrebels.backend.repository.InscripcionCursoRepository;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MercadoPagoService {
    private final RestClient restClient = RestClient.builder().baseUrl("https://api.mercadopago.com").build();
    private final InscripcionCursoRepository enrollmentRepository;
    private final String accessToken;
    private final String webhookSecret;
    private final String webhookUrl;
    private final String frontendUrl;

    public MercadoPagoService(InscripcionCursoRepository enrollmentRepository,
            @Value("${mercadopago.access-token:}") String accessToken,
            @Value("${mercadopago.webhook-secret:}") String webhookSecret,
            @Value("${mercadopago.webhook-url:}") String webhookUrl,
            @Value("${app.frontend-url:http://localhost:3000}") String frontendUrl) {
        this.enrollmentRepository = enrollmentRepository;
        this.accessToken = accessToken;
        this.webhookSecret = webhookSecret;
        this.webhookUrl = webhookUrl;
        this.frontendUrl = frontendUrl;
    }

    public Map<String, String> createCheckout(InscripcionCurso enrollment) {
        requireConfigured(accessToken, "MERCADOPAGO_ACCESS_TOKEN");
        try {
            Map<String, Object> request = new LinkedHashMap<>();
            request.put("items", new Object[] { Map.of(
                            "id", enrollment.getCourse().getId(),
                            "title", enrollment.getCourse().getTitle(),
                            "quantity", 1,
                            "currency_id", "MXN",
                            "unit_price", enrollment.getCourse().getPrice()) });
            request.put("payer", Map.of("email", enrollment.getUser().getEmail()));
            request.put("external_reference", enrollment.getId());
            request.put("back_urls", Map.of(
                            "success", frontendUrl + "/?payment=success",
                            "failure", frontendUrl + "/?payment=failure",
                            "pending", frontendUrl + "/?payment=pending"));
            request.put("auto_return", "approved");
            request.put("metadata", Map.of(
                            "enrollment_id", enrollment.getId(),
                            "course_id", enrollment.getCourse().getId(),
                            "user_id", enrollment.getUser().getId()));
            if (webhookUrl != null && !webhookUrl.isBlank() && webhookSecret != null && !webhookSecret.isBlank()) {
                request.put("notification_url", webhookUrl);
            }
            JsonNode response = restClient.post()
                    .uri("/checkout/preferences")
                    .header("Authorization", "Bearer " + accessToken)
                    .body(request)
                    .retrieve()
                    .body(JsonNode.class);
            if (response == null || response.path("id").isMissingNode()
                    || response.path("init_point").isMissingNode()) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Mercado Pago no devolvió una preferencia válida");
            }
            enrollment.setPaymentPreferenceId(response.path("id").asText());
            enrollmentRepository.save(enrollment);
            return Map.of("checkoutUrl", response.path("init_point").asText(),
                    "preferenceId", response.path("id").asText());
        } catch (ResponseStatusException exception) {
            throw exception;
        } catch (Exception exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "No se pudo iniciar el pago con Mercado Pago");
        }
    }

    public void verifyAndApplyPayment(String paymentId, String signature, String requestId) {
        requireConfigured(accessToken, "MERCADOPAGO_ACCESS_TOKEN");
        requireConfigured(webhookSecret, "MERCADOPAGO_WEBHOOK_SECRET");
        if (!validSignature(paymentId, signature, requestId)) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Firma de notificación no válida");
        }
        loadAndApplyPayment(paymentId, null);
    }

    public String verifyPaymentReturn(String paymentId, Long userId) {
        requireConfigured(accessToken, "MERCADOPAGO_ACCESS_TOKEN");
        return loadAndApplyPayment(paymentId, userId);
    }

    private String loadAndApplyPayment(String paymentId, Long expectedUserId) {
        try {
            JsonNode payment = restClient.get()
                    .uri("/v1/payments/{id}", paymentId)
                    .header("Authorization", "Bearer " + accessToken)
                    .retrieve()
                    .body(JsonNode.class);
            if (payment == null) {
                throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Mercado Pago no devolvió el pago");
            }
            String enrollmentId = payment.path("external_reference").asText("");
            InscripcionCurso enrollment = enrollmentRepository.findById(enrollmentId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Inscripción de pago no encontrada"));
            BigDecimal paidAmount = payment.path("transaction_amount").decimalValue();
            if (!paymentId.equals(payment.path("id").asText())
                    || enrollment.getCourse().getPrice().compareTo(paidAmount) != 0
                    || !"MXN".equals(payment.path("currency_id").asText())
                    || (expectedUserId != null && !expectedUserId.equals(enrollment.getUser().getId()))) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Los datos del pago no coinciden con la inscripción");
            }
            String status = payment.path("status").asText();
            enrollment.setPaymentId(paymentId);
            if ("approved".equals(status)) {
                enrollment.setPaymentStatus("PAID");
            } else if ("rejected".equals(status) || "cancelled".equals(status)) {
                enrollment.setPaymentStatus("REJECTED");
            }
            enrollmentRepository.save(enrollment);
            return enrollment.getPaymentStatus();
        } catch (ResponseStatusException exception) {
            throw exception;
        } catch (Exception exception) {
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "No se pudo verificar el pago con Mercado Pago");
        }
    }

    private boolean validSignature(String paymentId, String signature, String requestId) {
        if (paymentId == null || signature == null || requestId == null) return false;
        String timestamp = null;
        String suppliedHash = null;
        for (String part : signature.split(",")) {
            String[] pair = part.trim().split("=", 2);
            if (pair.length != 2) continue;
            if (pair[0].equals("ts")) timestamp = pair[1];
            if (pair[0].equals("v1")) suppliedHash = pair[1];
        }
        if (timestamp == null || suppliedHash == null) return false;
        try {
            String manifest = "id:" + paymentId + ";request-id:" + requestId + ";ts:" + timestamp + ";";
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(webhookSecret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] expected = mac.doFinal(manifest.getBytes(StandardCharsets.UTF_8));
            byte[] supplied = HexFormat.of().parseHex(suppliedHash);
            return MessageDigest.isEqual(expected, supplied);
        } catch (Exception exception) {
            return false;
        }
    }

    private static void requireConfigured(String value, String variableName) {
        if (value == null || value.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,
                    "Configura " + variableName + " para habilitar pagos reales");
        }
    }
}
