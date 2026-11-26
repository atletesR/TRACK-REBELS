package com.trackrebels.backend.service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.mock.web.MockMultipartFile;

import com.trackrebels.backend.dto.SolicitudEntrenadorRequest;
import com.trackrebels.backend.entity.Entrenador;
import com.trackrebels.backend.entity.SolicitudEntrenador;
import com.trackrebels.backend.entity.User;
import com.trackrebels.backend.repository.EntrenadorRepository;
import com.trackrebels.backend.repository.SolicitudEntrenadorRepository;
import com.trackrebels.backend.repository.UserRepository;

class SolicitudEntrenadorServiceTest {

    @Test
    void submitStoresEvidenceAsPendingWithoutPromotingApplicant() {
        SolicitudEntrenadorRepository applicationRepository = mock(SolicitudEntrenadorRepository.class);
        EntrenadorRepository coachRepository = mock(EntrenadorRepository.class);
        UserRepository userRepository = mock(UserRepository.class);
        CoachEvidenceStorage evidenceStorage = mock(CoachEvidenceStorage.class);
        SolicitudEntrenadorService service = new SolicitudEntrenadorService(
                applicationRepository, coachRepository, userRepository, evidenceStorage);
        User applicant = user(11L, "USER", "ana@test.com");

        when(applicationRepository.findByApplicantId(11L)).thenReturn(Optional.empty());
        when(applicationRepository.save(any(SolicitudEntrenador.class))).thenAnswer(invocation -> {
            SolicitudEntrenador application = invocation.getArgument(0);
            application.setId("application-id");
            return application;
        });

        byte[] pngSignature = {
                (byte) 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a
        };
        var evidence = new MockMultipartFile("evidence", "credential.png", "image/png", pngSignature);
        var request = new SolicitudEntrenadorRequest(
                "Running", 5, List.of("Running"), "Preparadora de corredores");

        var result = service.submit(applicant, request, evidence);

        assertEquals("PENDING", result.status());
        assertEquals("USER", applicant.getRole());
        assertEquals("credential.png", result.evidenceFileName());
        verify(evidenceStorage).save(anyString(), eq(pngSignature), eq("image/png"));
    }

    @Test
    void approvalCreatesVerifiedCoachAndPromotesApplicant() {
        SolicitudEntrenadorRepository applicationRepository = mock(SolicitudEntrenadorRepository.class);
        EntrenadorRepository coachRepository = mock(EntrenadorRepository.class);
        UserRepository userRepository = mock(UserRepository.class);
        CoachEvidenceStorage evidenceStorage = mock(CoachEvidenceStorage.class);
        SolicitudEntrenadorService service = new SolicitudEntrenadorService(
                applicationRepository, coachRepository, userRepository, evidenceStorage);
        User applicant = user(11L, "USER", "ana@test.com");
        User reviewer = user(99L, "ADMIN", "admin@test.com");
        SolicitudEntrenador application = new SolicitudEntrenador();
        application.setId("application-id");
        application.setApplicant(applicant);
        application.setSpecialty("Running");
        application.setExperienceYears(5);
        application.setDisciplines("Running,Atletismo");
        application.setStatus("PENDING");

        when(applicationRepository.findById("application-id")).thenReturn(Optional.of(application));
        when(coachRepository.findByAccountEmailIgnoreCase("ana@test.com")).thenReturn(Optional.empty());
        when(coachRepository.save(any(Entrenador.class))).thenAnswer(invocation -> {
            Entrenador coach = invocation.getArgument(0);
            coach.setId("coach-id");
            return coach;
        });
        when(userRepository.save(applicant)).thenReturn(applicant);
        when(applicationRepository.save(application)).thenReturn(application);

        var result = service.approve("application-id", reviewer);

        assertEquals("APPROVED", result.status());
        assertEquals("COACH", applicant.getRole());
        assertEquals("coach-id", applicant.getCoachId());
        ArgumentCaptor<Entrenador> savedCoach = ArgumentCaptor.forClass(Entrenador.class);
        verify(coachRepository).save(savedCoach.capture());
        assertTrue(savedCoach.getValue().getIsVerified());
        assertEquals(List.of("Running", "Atletismo"), savedCoach.getValue().getDisciplines());
    }

    private static User user(Long id, String role, String email) {
        User user = new User("Ana Runner", email, null, role);
        user.setId(id);
        return user;
    }
}
