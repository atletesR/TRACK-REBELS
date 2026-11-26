package com.trackrebels.backend.controller;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.security.core.Authentication;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.trackrebels.backend.entity.Curso;
import com.trackrebels.backend.entity.Entrenador;
import com.trackrebels.backend.entity.InscripcionCurso;
import com.trackrebels.backend.entity.MensajeCurso;
import com.trackrebels.backend.entity.User;
import com.trackrebels.backend.repository.CursoRepository;
import com.trackrebels.backend.repository.EntrenadorRepository;
import com.trackrebels.backend.repository.InscripcionCursoRepository;
import com.trackrebels.backend.repository.MensajeCursoRepository;
import com.trackrebels.backend.repository.UserRepository;
import com.trackrebels.backend.service.MercadoPagoService;
import com.trackrebels.backend.service.SessionUserService;

@RestController
@RequestMapping("/api")
public class CursoController {
    private static final long MAX_ATTACHMENT_BYTES = 30L * 1024 * 1024;
    private static final List<String> ALLOWED_MEDIA_TYPES = List.of(
            "image/jpeg", "image/png", "image/webp", "image/gif",
            "video/mp4", "video/webm", "video/quicktime");

    private final CursoRepository courseRepository;
    private final EntrenadorRepository coachRepository;
    private final InscripcionCursoRepository enrollmentRepository;
    private final MensajeCursoRepository messageRepository;
    private final UserRepository userRepository;
    private final SessionUserService sessionUserService;
    private final MercadoPagoService mercadoPagoService;
    private final Path uploadRoot;

    public CursoController(CursoRepository courseRepository, EntrenadorRepository coachRepository,
            InscripcionCursoRepository enrollmentRepository, MensajeCursoRepository messageRepository,
            UserRepository userRepository, SessionUserService sessionUserService,
            MercadoPagoService mercadoPagoService,
            @Value("${uploads.directory:uploads}") String uploadDirectory) {
        this.courseRepository = courseRepository;
        this.coachRepository = coachRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.messageRepository = messageRepository;
        this.userRepository = userRepository;
        this.sessionUserService = sessionUserService;
        this.mercadoPagoService = mercadoPagoService;
        this.uploadRoot = Path.of(uploadDirectory).toAbsolutePath().normalize();
    }

    @GetMapping("/courses")
    public List<Map<String, Object>> listCourses() {
        return courseRepository.findAll().stream().map(this::courseDto).toList();
    }

    @GetMapping("/coaches/{coachId}/courses")
    public List<Map<String, Object>> listCoachCourses(@PathVariable String coachId) {
        return courseRepository.findByCoachId(coachId).stream().map(this::courseDto).toList();
    }

    @PostMapping("/courses/{courseId}/checkout")
    public Map<String, Object> checkout(@PathVariable String courseId, Authentication authentication) {
        User user = sessionUserService.requireUser(authentication);
        Curso course = courseRepository.findById(courseId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Curso no encontrado"));
        InscripcionCurso enrollment = enrollmentRepository.findByCourseIdAndUserId(courseId, user.getId())
                .orElseGet(() -> {
                    InscripcionCurso created = new InscripcionCurso();
                    created.setCourse(course);
                    created.setUser(user);
                    return enrollmentRepository.save(created);
                });
        if ("PAID".equals(enrollment.getPaymentStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Ya tienes acceso a este curso");
        }
        Map<String, String> checkout = mercadoPagoService.createCheckout(enrollment);
        return Map.of("enrollmentId", enrollment.getId(), "checkoutUrl", checkout.get("checkoutUrl"));
    }

    @GetMapping("/courses/mine")
    public List<Map<String, Object>> myCourses(Authentication authentication) {
        User user = sessionUserService.requireUser(authentication);
        return enrollmentRepository.findByUserIdOrderByCreatedAtDesc(user.getId()).stream()
                .filter(enrollment -> "PAID".equals(enrollment.getPaymentStatus()))
                .map(this::enrollmentDto).toList();
    }

    @GetMapping("/coach/enrollments")
    public List<Map<String, Object>> coachEnrollments(Authentication authentication) {
        User coachAccount = requireCoachAccount(authentication);
        return enrollmentRepository.findByCourseCoachIdOrderByCreatedAtDesc(coachAccount.getCoachId()).stream()
                .filter(enrollment -> "PAID".equals(enrollment.getPaymentStatus()))
                .map(this::enrollmentDto).toList();
    }

    @PatchMapping("/coach/enrollments/{enrollmentId}/progress")
    public Map<String, Object> updateProgress(@PathVariable String enrollmentId,
            @RequestParam Integer progressPercent, Authentication authentication) {
        User coachAccount = requireCoachAccount(authentication);
        if (progressPercent < 0 || progressPercent > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El avance debe estar entre 0 y 100");
        }
        InscripcionCurso enrollment = enrollmentRepository.findById(enrollmentId)
                .filter(item -> item.getCourse().getCoach().getId().equals(coachAccount.getCoachId()))
                .filter(item -> "PAID".equals(item.getPaymentStatus()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Inscripción no encontrada"));
        enrollment.setProgressPercent(progressPercent);
        return enrollmentDto(enrollmentRepository.save(enrollment));
    }

    @GetMapping("/enrollments/{enrollmentId}/messages")
    public List<Map<String, Object>> messages(@PathVariable String enrollmentId, Authentication authentication) {
        InscripcionCurso enrollment = requireCourseAccess(enrollmentId, authentication);
        return messageRepository.findByEnrollmentIdOrderByCreatedAtAsc(enrollment.getId()).stream()
                .map(this::messageDto).toList();
    }

    @PostMapping(value = "/enrollments/{enrollmentId}/messages", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public Map<String, Object> sendMessage(@PathVariable String enrollmentId,
            @RequestParam(required = false) String text,
            @RequestPart(required = false) MultipartFile file, Authentication authentication) {
        InscripcionCurso enrollment = requireCourseAccess(enrollmentId, authentication);
        if ((text == null || text.isBlank()) && (file == null || file.isEmpty())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escribe un mensaje o adjunta una foto o video");
        }
        if (text != null && text.length() > 4000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El mensaje supera el límite de 4000 caracteres");
        }

        MensajeCurso message = new MensajeCurso();
        message.setEnrollment(enrollment);
        message.setSender(sessionUserService.requireUser(authentication));
        message.setText(text == null || text.isBlank() ? null : text.trim());
        if (file != null && !file.isEmpty()) saveAttachment(file, message);
        return messageDto(messageRepository.save(message));
    }

    @GetMapping("/course-messages/{messageId}/attachment")
    public ResponseEntity<Resource> attachment(@PathVariable String messageId, Authentication authentication) {
        MensajeCurso message = messageRepository.findById(messageId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Archivo no encontrado"));
        requireCourseAccess(message.getEnrollment().getId(), authentication);
        if (message.getAttachmentPath() == null || message.getAttachmentType() == null) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Este mensaje no contiene un archivo");
        }
        try {
            Path file = uploadRoot.resolve(message.getAttachmentPath()).normalize();
            if (!file.startsWith(uploadRoot) || !Files.exists(file)) {
                throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Archivo no encontrado");
            }
            Resource resource = new UrlResource(file.toUri());
            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(message.getAttachmentType()))
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + message.getAttachmentName() + "\"")
                    .body(resource);
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "No se pudo leer el archivo");
        }
    }

    private void saveAttachment(MultipartFile file, MensajeCurso message) {
        if (file.getSize() > MAX_ATTACHMENT_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "Cada foto o video debe pesar hasta 30 MB");
        }
        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_MEDIA_TYPES.contains(contentType.toLowerCase())) {
            throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Solo se permiten fotos y videos comunes");
        }
        String originalName = Path.of(file.getOriginalFilename() == null ? "archivo" : file.getOriginalFilename())
                .getFileName().toString();
        originalName = originalName.replaceAll("[\\r\\n\"\\\\]", "_");
        String suffix = originalName.contains(".") ? originalName.substring(originalName.lastIndexOf('.')) : "";
        String storedName = UUID.randomUUID() + suffix.replaceAll("[^A-Za-z0-9.]", "");
        try {
            Files.createDirectories(uploadRoot);
            Files.copy(file.getInputStream(), uploadRoot.resolve(storedName));
            message.setAttachmentName(originalName);
            message.setAttachmentType(contentType.toLowerCase());
            message.setAttachmentPath(storedName);
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "No se pudo guardar el archivo");
        }
    }

    private InscripcionCurso requireCourseAccess(String enrollmentId, Authentication authentication) {
        User user = sessionUserService.requireUser(authentication);
        InscripcionCurso enrollment = enrollmentRepository.findById(enrollmentId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Inscripción no encontrada"));
        boolean enrolledUser = enrollment.getUser().getId().equals(user.getId());
        boolean assignedCoach = "COACH".equals(user.getRole())
                && user.getCoachId() != null
                && user.getCoachId().equals(enrollment.getCourse().getCoach().getId());
        if (!"PAID".equals(enrollment.getPaymentStatus()) || (!enrolledUser && !assignedCoach)) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "No tienes acceso a este curso");
        }
        return enrollment;
    }

    private User requireCoachAccount(Authentication authentication) {
        User user = sessionUserService.requireUser(authentication);
        if (!"COACH".equals(user.getRole()) || user.getCoachId() == null) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Esta sección es solo para entrenadores");
        }
        return user;
    }

    private Map<String, Object> courseDto(Curso course) {
        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", course.getId());
        dto.put("title", course.getTitle());
        dto.put("description", course.getDescription());
        dto.put("level", course.getLevel());
        dto.put("durationWeeks", course.getDurationWeeks());
        dto.put("sessionsPerWeek", course.getSessionsPerWeek());
        dto.put("price", course.getPrice());
        dto.put("image", course.getImage());
        dto.put("coach", Map.of(
                "id", course.getCoach().getId(),
                "name", course.getCoach().getName(),
                "specialty", course.getCoach().getSpecialty(),
                "rating", course.getCoach().getRating(),
                "image", course.getCoach().getImage()));
        return dto;
    }

    private Map<String, Object> enrollmentDto(InscripcionCurso enrollment) {
        Map<String, Object> dto = new LinkedHashMap<>(courseDto(enrollment.getCourse()));
        dto.put("enrollmentId", enrollment.getId());
        dto.put("progressPercent", enrollment.getProgressPercent());
        dto.put("user", Map.of("id", enrollment.getUser().getId(), "name", enrollment.getUser().getName(),
                "email", enrollment.getUser().getEmail()));
        return dto;
    }

    private Map<String, Object> messageDto(MensajeCurso message) {
        Map<String, Object> dto = new LinkedHashMap<>();
        dto.put("id", message.getId());
        dto.put("text", message.getText());
        dto.put("senderId", message.getSender().getId());
        dto.put("senderName", message.getSender().getName());
        dto.put("senderRole", message.getSender().getRole());
        dto.put("createdAt", message.getCreatedAt());
        dto.put("attachmentName", message.getAttachmentName());
        dto.put("attachmentType", message.getAttachmentType());
        dto.put("attachmentUrl", message.getAttachmentPath() == null ? null
                : "/api/course-messages/" + message.getId() + "/attachment");
        return dto;
    }
}
