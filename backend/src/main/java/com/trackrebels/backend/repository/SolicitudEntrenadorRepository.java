package com.trackrebels.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.trackrebels.backend.entity.SolicitudEntrenador;

public interface SolicitudEntrenadorRepository extends JpaRepository<SolicitudEntrenador, String> {
    Optional<SolicitudEntrenador> findByApplicantId(Long applicantId);
    List<SolicitudEntrenador> findByStatusOrderBySubmittedAtAsc(String status);
}
