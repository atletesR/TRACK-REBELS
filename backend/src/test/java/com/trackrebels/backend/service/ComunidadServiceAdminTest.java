package com.trackrebels.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.inOrder;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.mockito.InOrder;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.trackrebels.backend.entity.Comunidad;
import com.trackrebels.backend.repository.ComunidadRepository;
import com.trackrebels.backend.repository.MembresiaComunidadRepository;
import com.trackrebels.backend.repository.PublicacionRepository;

class ComunidadServiceAdminTest {
    private static final String COMMUNITY_ID = "community-1";

    private final ComunidadRepository comunidadRepository = mock(ComunidadRepository.class);
    private final MembresiaComunidadRepository membresiaRepository = mock(MembresiaComunidadRepository.class);
    private final PublicacionRepository publicacionRepository = mock(PublicacionRepository.class);
    private final ComunidadService service = new ComunidadService(
            comunidadRepository, membresiaRepository, publicacionRepository);

    @Test
    void createsAdminCommunityWithoutAssigningOwnerOrMembership() {
        Comunidad draft = validCommunity();
        when(comunidadRepository.save(draft)).thenReturn(draft);

        Comunidad created = service.createCommunityAsAdmin(draft);

        assertNull(created.getOwnerId());
        assertEquals("0 Miembros", created.getMembersCount());
        verify(membresiaRepository, never()).save(org.mockito.ArgumentMatchers.any());
    }

    @Test
    void adminUpdatePreservesOwnerAndMembershipCount() {
        Comunidad existing = validCommunity();
        existing.setOwnerId(42L);
        existing.setMembersCount("8 Miembros");
        Comunidad changes = validCommunity();
        changes.setName("Runners del norte");
        when(comunidadRepository.findById(COMMUNITY_ID)).thenReturn(Optional.of(existing));
        when(comunidadRepository.save(existing)).thenReturn(existing);

        Comunidad updated = service.updateCommunityAsAdmin(COMMUNITY_ID, changes);

        assertEquals("Runners del norte", updated.getName());
        assertEquals(42L, updated.getOwnerId());
        assertEquals("8 Miembros", updated.getMembersCount());
    }

    @Test
    void refusesToDeleteCommunityWithPostsAndKeepsMemberships() {
        Comunidad community = validCommunity();
        when(comunidadRepository.findById(COMMUNITY_ID)).thenReturn(Optional.of(community));
        when(publicacionRepository.countByCommunityId(COMMUNITY_ID)).thenReturn(1L);

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class, () -> service.deleteCommunityAsAdmin(COMMUNITY_ID));

        assertEquals(HttpStatus.CONFLICT, exception.getStatusCode());
        verify(membresiaRepository, never()).deleteByCommunityId(COMMUNITY_ID);
        verify(comunidadRepository, never()).delete(community);
    }

    @Test
    void removesMembershipsBeforeDeletingCommunityWithoutPosts() {
        Comunidad community = validCommunity();
        when(comunidadRepository.findById(COMMUNITY_ID)).thenReturn(Optional.of(community));
        when(publicacionRepository.countByCommunityId(COMMUNITY_ID)).thenReturn(0L);

        service.deleteCommunityAsAdmin(COMMUNITY_ID);

        InOrder deletionOrder = inOrder(membresiaRepository, comunidadRepository);
        deletionOrder.verify(membresiaRepository).deleteByCommunityId(COMMUNITY_ID);
        deletionOrder.verify(comunidadRepository).delete(community);
    }

    private static Comunidad validCommunity() {
        Comunidad community = new Comunidad();
        community.setName("Runners del norte");
        community.setDiscipline("Running");
        community.setLevel("INTERMEDIO");
        community.setType("RECREACION");
        community.setVisibility("PUBLICA");
        return community;
    }
}
