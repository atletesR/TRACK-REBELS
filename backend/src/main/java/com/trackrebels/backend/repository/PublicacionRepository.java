package com.trackrebels.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.trackrebels.backend.entity.Publicacion;

/** Acceso a las publicaciones de actividad. */
public interface PublicacionRepository extends JpaRepository<Publicacion, String> {
    java.util.List<Publicacion> findByCommunityIdOrderByCreatedAtDesc(String communityId);
    long countByCommunityId(String communityId);
}