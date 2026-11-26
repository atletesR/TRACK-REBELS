package com.trackrebels.backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.trackrebels.backend.entity.MeGustaPublicacion;

public interface MeGustaPublicacionRepository extends JpaRepository<MeGustaPublicacion, String> {
    long countByPublicationId(String publicationId);
    Optional<MeGustaPublicacion> findByPublicationIdAndUserId(String publicationId, Long userId);
}
