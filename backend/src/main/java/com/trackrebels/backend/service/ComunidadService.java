package com.trackrebels.backend.service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import com.trackrebels.backend.entity.Comunidad;
import com.trackrebels.backend.entity.MembresiaComunidad;
import com.trackrebels.backend.entity.User;
import com.trackrebels.backend.dto.CommunityJoinRequestDto;
import com.trackrebels.backend.dto.CommunityMembershipResult;
import com.trackrebels.backend.dto.CommunitySummaryDto;
import com.trackrebels.backend.repository.ComunidadRepository;
import com.trackrebels.backend.repository.CommunitySummaryProjection;
import com.trackrebels.backend.repository.MembresiaComunidadRepository;
import com.trackrebels.backend.repository.PublicacionRepository;

/** Contiene las operaciones de negocio de las comunidades. */
@Service
public class ComunidadService extends ServicioCrud<Comunidad> {

    private static final String ACTIVE = "ACTIVE";
    private static final String PENDING = "PENDING";
    private static final String OWNER = "OWNER";
    private static final Set<String> DISCIPLINES = Set.of(
            "Atletismo", "Running", "Ciclismo", "Natación", "Fútbol", "Gimnasio", "Trail Running", "Otros deportes");
    private static final Set<String> LEVELS = Set.of("PRINCIPIANTE", "INTERMEDIO", "AVANZADO");
    private static final Set<String> TYPES = Set.of("ENTRENAMIENTO", "COMPETICION", "RECREACION", "APRENDIZAJE");
    private static final Set<String> VISIBILITIES = Set.of("PUBLICA", "PRIVADA");

    private final ComunidadRepository comunidadRepository;
    private final MembresiaComunidadRepository membresiaRepository;
    private final PublicacionRepository publicacionRepository;

    public ComunidadService(
            ComunidadRepository repositorio,
            MembresiaComunidadRepository membresiaRepository,
            PublicacionRepository publicacionRepository) {
        super(repositorio);
        this.comunidadRepository = repositorio;
        this.membresiaRepository = membresiaRepository;
        this.publicacionRepository = publicacionRepository;
    }

    @Transactional(readOnly = true)
    public Page<CommunitySummaryDto> search(
            String search,
            String discipline,
            String location,
            String level,
            String type,
            String sort,
            int page,
            int size,
            boolean mineOnly,
            boolean excludeJoined,
            User viewer) {
        if (page < 0 || size < 1 || size > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La página o el tamaño no son válidos");
        }
        if (mineOnly && viewer == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Inicia sesión para ver tus comunidades");
        }

        Page<CommunitySummaryProjection> results = comunidadRepository.search(
                optionalText(search),
                optionalText(discipline),
                optionalText(location),
                normalizedEnum(level),
                normalizedEnum(type),
                viewer == null ? null : viewer.getId(),
                mineOnly,
                excludeJoined,
                PageRequest.of(page, size, sortOrder(sort)));

        Map<String, MembresiaComunidad> memberships = viewer == null
                ? Map.of()
                : membresiaRepository.findByUserId(viewer.getId()).stream()
                        .collect(Collectors.toMap(
                                membership -> membership.getCommunity().getId(),
                                Function.identity(),
                                (first, ignored) -> first));
        return results.map(row -> toSummary(row, memberships.get(row.getId())));
    }

    @Transactional
    public Comunidad createCommunity(Comunidad community, User creator) {
        requireCreatorRole(creator);
        validateCommunity(community);
        community.setId(null);
        community.setOwnerId(creator.getId());
        community.setCreatedAt(LocalDateTime.now());
        community.setMembersCount("1 Miembro");
        community.setIsMember(true);
        community.setHasUnread(false);
        Comunidad created = comunidadRepository.save(community);

        MembresiaComunidad membership = new MembresiaComunidad();
        membership.setCommunity(created);
        membership.setUser(creator);
        membership.setStatus(ACTIVE);
        membership.setRole(OWNER);
        membership.setJoinedAt(LocalDateTime.now());
        membresiaRepository.save(membership);
        return created;
    }

    @Transactional
    public Comunidad createCommunityAsAdmin(Comunidad community) {
        validateCommunity(community);
        community.setId(null);
        community.setOwnerId(null);
        community.setCreatedAt(LocalDateTime.now());
        community.setMembersCount("0 Miembros");
        community.setIsMember(false);
        community.setHasUnread(false);
        return comunidadRepository.save(community);
    }

    @Transactional
    public Comunidad updateCommunityAsAdmin(String id, Comunidad changes) {
        Comunidad community = requireCommunity(id);
        validateCommunity(changes);
        community.setName(changes.getName());
        community.setDescription(changes.getDescription());
        community.setDiscipline(changes.getDiscipline());
        community.setLocation(changes.getLocation());
        community.setLevel(changes.getLevel());
        community.setType(changes.getType());
        community.setVisibility(changes.getVisibility());
        community.setImage(changes.getImage());
        return comunidadRepository.save(community);
    }

    @Transactional
    public void deleteCommunityAsAdmin(String id) {
        Comunidad community = requireCommunity(id);
        if (publicacionRepository.countByCommunityId(id) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede eliminar una comunidad con publicaciones");
        }
        membresiaRepository.deleteByCommunityId(id);
        comunidadRepository.delete(community);
    }

    @Transactional
    public Comunidad updateCommunity(String id, Comunidad changes, User actor) {
        Comunidad community = requireCommunity(id);
        requireOwner(community, actor);
        validateCommunity(changes);
        community.setName(changes.getName().trim());
        community.setDescription(trimToNull(changes.getDescription()));
        community.setDiscipline(changes.getDiscipline().trim());
        community.setLocation(trimToNull(changes.getLocation()));
        community.setLevel(normalizedEnum(changes.getLevel()));
        community.setType(normalizedEnum(changes.getType()));
        community.setVisibility(normalizedEnum(changes.getVisibility()));
        community.setImage(trimToNull(changes.getImage()));
        return comunidadRepository.save(community);
    }

    @Transactional
    public void deleteCommunity(String id, User actor) {
        Comunidad community = requireCommunity(id);
        requireOwner(community, actor);
        if (publicacionRepository.countByCommunityId(id) > 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "No se puede eliminar una comunidad con publicaciones");
        }
        if (membresiaRepository.countByCommunityIdAndStatus(id, ACTIVE) > 1) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "La comunidad tiene otros miembros; elimínalos antes de continuar");
        }
        membresiaRepository.deleteByCommunityId(id);
        comunidadRepository.delete(community);
    }

    @Transactional
    public CommunityMembershipResult join(String communityId, User user) {
        Comunidad community = requireCommunity(communityId);
        var existing = membresiaRepository.findByCommunityIdAndUserId(communityId, user.getId());
        if (existing.isPresent()) {
            MembresiaComunidad membership = existing.get();
            return membershipResult(communityId, membership.getStatus());
        }

        boolean privateCommunity = "PRIVADA".equals(community.getVisibility());
        MembresiaComunidad membership = new MembresiaComunidad();
        membership.setCommunity(community);
        membership.setUser(user);
        membership.setStatus(privateCommunity ? PENDING : ACTIVE);
        membership.setRole("MEMBER");
        if (!privateCommunity) membership.setJoinedAt(LocalDateTime.now());
        membresiaRepository.save(membership);
        return membershipResult(communityId, membership.getStatus());
    }

    @Transactional
    public CommunityMembershipResult leave(String communityId, User user) {
        requireCommunity(communityId);
        var existing = membresiaRepository.findByCommunityIdAndUserId(communityId, user.getId());
        if (existing.isEmpty()) return membershipResult(communityId, "NONE");
        if (OWNER.equals(existing.get().getRole())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT,
                    "El creador no puede salir de su comunidad");
        }
        membresiaRepository.delete(existing.get());
        return membershipResult(communityId, "NONE");
    }

    @Transactional(readOnly = true)
    public List<CommunityJoinRequestDto> pendingRequests(String communityId, User actor) {
        Comunidad community = requireCommunity(communityId);
        requireOwner(community, actor);
        return membresiaRepository.findByCommunityIdAndStatus(communityId, PENDING).stream()
                .map(membership -> new CommunityJoinRequestDto(
                        membership.getId(),
                        membership.getUser().getName(),
                        membership.getUser().getRole(),
                        membership.getRequestedAt()))
                .toList();
    }

    @Transactional
    public CommunityMembershipResult approveRequest(String communityId, String requestId, User actor) {
        Comunidad community = requireCommunity(communityId);
        requireOwner(community, actor);
        MembresiaComunidad membership = requirePendingRequest(communityId, requestId);
        membership.setStatus(ACTIVE);
        membership.setJoinedAt(LocalDateTime.now());
        membresiaRepository.save(membership);
        return membershipResult(communityId, ACTIVE);
    }

    @Transactional
    public void rejectRequest(String communityId, String requestId, User actor) {
        Comunidad community = requireCommunity(communityId);
        requireOwner(community, actor);
        membresiaRepository.delete(requirePendingRequest(communityId, requestId));
    }

    private CommunityMembershipResult membershipResult(String communityId, String status) {
        return new CommunityMembershipResult(
                communityId,
                status,
                ACTIVE.equals(status),
                membresiaRepository.countByCommunityIdAndStatus(communityId, ACTIVE));
    }

    private CommunitySummaryDto toSummary(CommunitySummaryProjection row, MembresiaComunidad membership) {
        String status = membership == null ? "NONE" : membership.getStatus();
        long memberCount = row.getMemberCount() == null ? 0 : row.getMemberCount();
        return new CommunitySummaryDto(
                row.getId(),
                row.getName(),
                row.getDiscipline(),
                row.getDescription(),
                row.getLocation(),
                row.getLevel(),
                row.getCommunityType(),
                row.getVisibility(),
                row.getImage(),
                memberCount,
                memberCount + (memberCount == 1 ? " Miembro" : " Miembros"),
                row.getPostCount() == null ? 0 : row.getPostCount(),
                row.getLastActivityAt(),
                ACTIVE.equals(status),
                Boolean.TRUE.equals(row.getHasUnread()),
                status,
                membership == null ? null : membership.getRole());
    }

    private MembresiaComunidad requirePendingRequest(String communityId, String requestId) {
        MembresiaComunidad membership = membresiaRepository.findById(requestId)
                .filter(item -> communityId.equals(item.getCommunity().getId()) && PENDING.equals(item.getStatus()))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Solicitud no encontrada"));
        return membership;
    }

    private Comunidad requireCommunity(String id) {
        return comunidadRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Comunidad no encontrada"));
    }

    private void requireOwner(Comunidad community, User actor) {
        boolean ownerIdMatches = actor.getId().equals(community.getOwnerId());
        boolean ownerMembership = membresiaRepository
                .findByCommunityIdAndUserIdAndStatus(community.getId(), actor.getId(), ACTIVE)
                .map(membership -> OWNER.equals(membership.getRole()))
                .orElse(false);
        if (!ownerIdMatches && !ownerMembership) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Solo el creador puede gestionar esta comunidad");
        }
    }

    private void requireCreatorRole(User creator) {
        if (!"USER".equals(creator.getRole()) && !"COACH".equals(creator.getRole())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN,
                    "Solo atletas y entrenadores pueden crear comunidades");
        }
    }

    private void validateCommunity(Comunidad community) {
        if (community.getName() == null || community.getName().isBlank() || community.getName().length() > 100) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "El nombre debe tener entre 1 y 100 caracteres");
        }
        if (!DISCIPLINES.contains(community.getDiscipline())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecciona un deporte válido");
        }
        if (!LEVELS.contains(normalizedEnum(community.getLevel()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecciona un nivel deportivo válido");
        }
        if (!TYPES.contains(normalizedEnum(community.getType()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecciona un tipo de comunidad válido");
        }
        if (!VISIBILITIES.contains(normalizedEnum(community.getVisibility()))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecciona una privacidad válida");
        }
        if (community.getLocation() != null && community.getLocation().length() > 160) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La ubicación no puede superar 160 caracteres");
        }
        if (community.getDescription() != null && community.getDescription().length() > 1000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La descripción no puede superar 1000 caracteres");
        }
        if (community.getImage() != null && community.getImage().length() > 500) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La imagen no puede superar 500 caracteres");
        }
        community.setName(community.getName().trim());
        community.setDiscipline(community.getDiscipline().trim());
        community.setDescription(trimToNull(community.getDescription()));
        community.setLocation(trimToNull(community.getLocation()));
        community.setLevel(normalizedEnum(community.getLevel()));
        community.setType(normalizedEnum(community.getType()));
        community.setVisibility(normalizedEnum(community.getVisibility()));
        community.setImage(trimToNull(community.getImage()));
    }

    private static String optionalText(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static String normalizedEnum(String value) {
        return value == null ? null : value.trim().toUpperCase(Locale.ROOT);
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static Sort sortOrder(String sort) {
        return switch (sort == null ? "POPULAR" : sort.trim().toUpperCase(Locale.ROOT)) {
            case "ACTIVITY" -> Sort.by(Sort.Order.desc("lastActivityAt"), Sort.Order.desc("postCount"));
            case "MEMBERS" -> Sort.by(Sort.Order.desc("memberCount"), Sort.Order.desc("lastActivityAt"));
            case "POPULAR" -> Sort.by(
                    Sort.Order.desc("postCount"),
                    Sort.Order.desc("memberCount"),
                    Sort.Order.desc("lastActivityAt"));
            default -> throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Ordenamiento no válido");
        };
    }
}