package com.trackrebels.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.trackrebels.backend.entity.InscripcionCurso;

public interface InscripcionCursoRepository extends JpaRepository<InscripcionCurso, String> {
    List<InscripcionCurso> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<InscripcionCurso> findByCourseCoachIdOrderByCreatedAtDesc(String coachId);
    Optional<InscripcionCurso> findByCourseIdAndUserId(String courseId, Long userId);
}
