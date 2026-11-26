package com.trackrebels.backend.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;

import com.trackrebels.backend.entity.Curso;

public interface CursoRepository extends JpaRepository<Curso, String> {
    List<Curso> findByCoachId(String coachId);
}
