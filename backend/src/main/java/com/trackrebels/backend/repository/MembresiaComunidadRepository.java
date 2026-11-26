package com.trackrebels.backend.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.trackrebels.backend.entity.MembresiaComunidad;

public interface MembresiaComunidadRepository extends JpaRepository<MembresiaComunidad, String> {
    List<MembresiaComunidad> findByUserId(Long userId);
    List<MembresiaComunidad> findByCommunityIdAndStatus(String communityId, String status);
    List<MembresiaComunidad> findByUserIdAndStatus(Long userId, String status);
    Optional<MembresiaComunidad> findByCommunityIdAndUserId(String communityId, Long userId);
    Optional<MembresiaComunidad> findByCommunityIdAndUserIdAndStatus(String communityId, Long userId, String status);
    boolean existsByCommunityIdAndUserId(String communityId, Long userId);
    long countByCommunityId(String communityId);
    long countByCommunityIdAndStatus(String communityId, String status);
    void deleteByCommunityId(String communityId);
    void deleteByCommunityIdAndUserId(String communityId, Long userId);
}
