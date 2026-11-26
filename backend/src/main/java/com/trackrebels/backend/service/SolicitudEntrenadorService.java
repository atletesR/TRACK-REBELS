package com.trackrebels.backend.service;

import java.io.IOException;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

import com.trackrebels.backend.dto.SolicitudEntrenadorDto;
import com.trackrebels.backend.dto.SolicitudEntrenadorRequest;
import com.trackrebels.backend.entity.Entrenador;
import com.trackrebels.backend.entity.SolicitudEntrenador;
import com.trackrebels.backend.entity.User;
import com.trackrebels.backend.repository.EntrenadorRepository;
import com.trackrebels.backend.repository.SolicitudEntrenadorRepository;
import com.trackrebels.backend.repository.UserRepository;

@Service
public class SolicitudEntrenadorService {

    private static final String PENDING = "PENDING";
    private static final String APPROVED = "APPROVED";
    private static final String REJECTED = "REJECTED";
    private static final long MAX_EVIDENCE_BYTES = 10L * 1024 * 1024;
    private static final String PDF_TYPE = "application/pdf";
    private static final Set<String> ALLOWED_DISCIPLINES = Set.of(
            "Atletismo", "Running", "Ciclismo", "Natación", "Fútbol", "Gimnasio", "Trail Running", "Otros deportes");

    private final SolicitudEntrenadorRepository applicationRepository;
    private final EntrenadorRepository coachRepository;
    private final UserRepository userRepository;
    private final CoachEvidenceStorage evidenceStorage;

    public SolicitudEntrenadorService(
            SolicitudEntrenadorRepository applicationRepository,
            EntrenadorRepository coachRepository,
            UserRepository userRepository,
            CoachEvidenceStorage evidenceStorage) {
        this.applicationRepository = applicationRepository;
        this.coachRepository = coachRepository;
        this.userRepository = userRepository;
        this.evidenceStorage = evidenceStorage;
    }

    @Transactional
    public SolicitudEntrenadorDto submit(
            User applicant,
            SolicitudEntrenadorRequest request,
            MultipartFile evidence) {
        if (!"USER".equals(applicant.getRole())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Solo las cuentas de atleta pueden solicitar el rol de entrenador");
        }

        SolicitudEntrenador application = applicationRepository.findByApplicantId(applicant.getId()).orElse(null);
        if (application != null && !REJECTED.equals(application.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "Ya existe una solicitud de entrenador pendiente o aprobada");
        }

        List<String> disciplines = request.disciplines().stream()
                .map(String::trim)
                .filter(value -> !value.isBlank())
                .distinct()
                .toList();
        if (disciplines.isEmpty() || request.experienceYears() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Indica tus disciplinas y años de experiencia");
        }
        if (!ALLOWED_DISCIPLINES.containsAll(disciplines)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecciona disciplinas válidas");
        }

        byte[] evidenceBytes = readEvidence(evidence);
        EvidenceType evidenceType = validateEvidence(evidence.getContentType(), evidenceBytes);
        String storedFileName = UUID.randomUUID() + "." + evidenceType.extension();
        evidenceStorage.save(storedFileName, evidenceBytes, evidenceType.contentType());

        if (application == null) {
            application = new SolicitudEntrenador();
            application.setApplicant(applicant);
        }
        application.setSpecialty(request.specialty().trim());
        application.setExperienceYears(request.experienceYears());
        application.setDisciplines(String.join(",", disciplines));
        application.setBio(request.bio() == null || request.bio().isBlank() ? null : request.bio().trim());
        application.setEvidencePath(storedFileName);
        application.setEvidenceFileName(safeOriginalFileName(evidence.getOriginalFilename()));
        application.setEvidenceContentType(evidenceType.contentType());
        application.setStatus(PENDING);
        application.setReviewNote(null);
        application.setReviewedBy(null);
        application.setReviewedAt(null);
        application.setSubmittedAt(LocalDateTime.now());
        return toDto(applicationRepository.save(application));
    }

    @Transactional(readOnly = true)
    public SolicitudEntrenadorDto findMine(User applicant) {
        return applicationRepository.findByApplicantId(applicant.getId())
                .map(SolicitudEntrenadorService::toDto)
                .orElse(null);
    }

    @Transactional(readOnly = true)
    public List<SolicitudEntrenadorDto> findPending() {
        return applicationRepository.findByStatusOrderBySubmittedAtAsc(PENDING).stream()
                .map(SolicitudEntrenadorService::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public EvidenceFile loadEvidence(String id) {
        SolicitudEntrenador application = requireApplication(id);
        return new EvidenceFile(evidenceStorage.load(application.getEvidencePath()),
                application.getEvidenceContentType(), application.getEvidenceFileName());
    }

    @Transactional
    public SolicitudEntrenadorDto approve(String id, User reviewer) {
        SolicitudEntrenador application = requirePending(id);
        User applicant = application.getApplicant();

        Entrenador coach = coachRepository.findByAccountEmailIgnoreCase(applicant.getEmail())
                .orElseGet(Entrenador::new);
        coach.setName(applicant.getName());
        coach.setSpecialty(application.getSpecialty());
        coach.setExperienceYears(application.getExperienceYears());
        coach.setDisciplines(Arrays.stream(application.getDisciplines().split(","))
                .map(String::trim)
                .filter(value -> !value.isBlank())
                .collect(Collectors.toList()));
        coach.setBio(application.getBio());
        coach.setAccountEmail(applicant.getEmail());
        coach.setIsVerified(true);
        if (coach.getRating() == null) coach.setRating(0.0);
        if (coach.getIsFeatured() == null) coach.setIsFeatured(false);
        coach = coachRepository.save(coach);

        applicant.setRole("COACH");
        applicant.setCoachId(coach.getId());
        userRepository.save(applicant);

        application.setStatus(APPROVED);
        application.setReviewedBy(reviewer);
        application.setReviewedAt(LocalDateTime.now());
        application.setReviewNote(null);
        return toDto(applicationRepository.save(application));
    }

    @Transactional
    public SolicitudEntrenadorDto reject(String id, User reviewer, String reason) {
        SolicitudEntrenador application = requirePending(id);
        application.setStatus(REJECTED);
        application.setReviewedBy(reviewer);
        application.setReviewedAt(LocalDateTime.now());
        application.setReviewNote(reason.trim());
        return toDto(applicationRepository.save(application));
    }

    private SolicitudEntrenador requirePending(String id) {
        SolicitudEntrenador application = requireApplication(id);
        if (!PENDING.equals(application.getStatus())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "La solicitud ya fue revisada");
        }
        return application;
    }

    private SolicitudEntrenador requireApplication(String id) {
        return applicationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Solicitud no encontrada"));
    }

    private static byte[] readEvidence(MultipartFile evidence) {
        if (evidence == null || evidence.isEmpty()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Adjunta una foto o un PDF de acreditación");
        }
        if (evidence.getSize() > MAX_EVIDENCE_BYTES) {
            throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "El archivo debe pesar hasta 10 MB");
        }

        try {
            byte[] contents = evidence.getBytes();
            if (contents.length > MAX_EVIDENCE_BYTES) {
                throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "El archivo debe pesar hasta 10 MB");
            }
            return contents;
        } catch (IOException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No se pudo leer el archivo", exception);
        }
    }

    private static EvidenceType validateEvidence(String fileContentType, byte[] contents) {
        String contentType = fileContentType == null
                ? ""
                : fileContentType.toLowerCase(Locale.ROOT);
        EvidenceType type = switch (contentType) {
            case "image/jpeg" -> new EvidenceType("jpg", "image/jpeg");
            case "image/png" -> new EvidenceType("png", "image/png");
            case PDF_TYPE -> new EvidenceType("pdf", PDF_TYPE);
            default -> throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                    "Adjunta una imagen JPG, PNG o un documento PDF");
        };

        byte[] signature = Arrays.copyOf(contents, Math.min(contents.length, 8));
        if (!type.matches(signature)) {
            throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE,
                    "El contenido del archivo no coincide con su formato");
        }
        return type;
    }

    private static String safeOriginalFileName(String fileName) {
        String safeName = fileName == null ? "acreditacion" : fileName.replace('\\', '/');
        safeName = safeName.substring(safeName.lastIndexOf('/') + 1)
                .replaceAll("[\\r\\n\\p{Cntrl}]", "_");
        if (safeName.isBlank()) return "acreditacion";
        return safeName.length() > 255 ? safeName.substring(safeName.length() - 255) : safeName;
    }

    private static SolicitudEntrenadorDto toDto(SolicitudEntrenador application) {
        return new SolicitudEntrenadorDto(
                application.getId(),
                application.getApplicant().getId(),
                application.getApplicant().getName(),
                application.getApplicant().getEmail(),
                application.getSpecialty(),
                application.getExperienceYears(),
                Arrays.stream(application.getDisciplines().split(","))
                        .map(String::trim)
                        .filter(value -> !value.isBlank())
                        .toList(),
                application.getBio(),
                application.getEvidenceFileName(),
                application.getEvidenceContentType(),
                application.getStatus(),
                application.getSubmittedAt(),
                application.getReviewedAt(),
                application.getReviewNote());
    }

    public record EvidenceFile(Resource resource, String contentType, String fileName) {}

    private record EvidenceType(String extension, String contentType) {
        private boolean matches(byte[] signature) {
            return switch (extension) {
                case "jpg" -> signature.length >= 3
                        && (signature[0] & 0xff) == 0xff
                        && (signature[1] & 0xff) == 0xd8
                        && (signature[2] & 0xff) == 0xff;
                case "png" -> signature.length >= 8
                        && signature[0] == (byte) 0x89
                        && signature[1] == 0x50
                        && signature[2] == 0x4e
                        && signature[3] == 0x47
                        && signature[4] == 0x0d
                        && signature[5] == 0x0a
                        && signature[6] == 0x1a
                        && signature[7] == 0x0a;
                case "pdf" -> signature.length >= 5
                        && signature[0] == '%'
                        && signature[1] == 'P'
                        && signature[2] == 'D'
                        && signature[3] == 'F'
                        && signature[4] == '-';
                default -> false;
            };
        }
    }
}
