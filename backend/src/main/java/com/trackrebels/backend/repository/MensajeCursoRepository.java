package com.trackrebels.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.trackrebels.backend.entity.MensajeCurso;

public interface MensajeCursoRepository extends JpaRepository<MensajeCurso, String> {
    List<MensajeCurso> findByEnrollmentIdOrderByCreatedAtAsc(String enrollmentId);
}
