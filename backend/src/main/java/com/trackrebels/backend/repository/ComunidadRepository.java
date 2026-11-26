package com.trackrebels.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.trackrebels.backend.entity.Comunidad;

/** Acceso a las comunidades deportivas. */
public interface ComunidadRepository extends JpaRepository<Comunidad, String> {

    @Query(
            value = """
                    select c.id as id,
                           c.name as name,
                           c.discipline as discipline,
                           c.description as description,
                           c.location as location,
                           c.level as level,
                           c.type as communityType,
                           c.visibility as visibility,
                           c.image as image,
                           count(distinct m.id) as memberCount,
                           count(distinct p.id) as postCount,
                           coalesce(max(p.createdAt), c.createdAt) as lastActivityAt,
                           c.hasUnread as hasUnread
                    from Comunidad c
                    left join MembresiaComunidad m
                           on m.community.id = c.id and m.status = 'ACTIVE'
                    left join Publicacion p on p.communityId = c.id
                    where (:search is null
                           or lower(c.name) like lower(concat('%', :search, '%'))
                           or lower(coalesce(c.description, '')) like lower(concat('%', :search, '%')))
                      and (:discipline is null or lower(c.discipline) = lower(:discipline))
                      and (:location is null or lower(coalesce(c.location, '')) like lower(concat('%', :location, '%')))
                      and (:level is null or c.level = :level)
                      and (:communityType is null or c.type = :communityType)
                      and (:mineOnly = false or exists (
                             select mine.id from MembresiaComunidad mine
                             where mine.community.id = c.id and mine.user.id = :userId and mine.status = 'ACTIVE'))
                      and (:excludeJoined = false or :userId is null or not exists (
                             select joined.id from MembresiaComunidad joined
                             where joined.community.id = c.id and joined.user.id = :userId and joined.status = 'ACTIVE'))
                    group by c.id, c.name, c.discipline, c.description, c.location,
                             c.level, c.type, c.visibility, c.image, c.hasUnread, c.createdAt
                    """,
            countQuery = """
                    select count(c)
                    from Comunidad c
                    where (:search is null
                           or lower(c.name) like lower(concat('%', :search, '%'))
                           or lower(coalesce(c.description, '')) like lower(concat('%', :search, '%')))
                      and (:discipline is null or lower(c.discipline) = lower(:discipline))
                      and (:location is null or lower(coalesce(c.location, '')) like lower(concat('%', :location, '%')))
                      and (:level is null or c.level = :level)
                      and (:communityType is null or c.type = :communityType)
                      and (:mineOnly = false or exists (
                             select mine.id from MembresiaComunidad mine
                             where mine.community.id = c.id and mine.user.id = :userId and mine.status = 'ACTIVE'))
                      and (:excludeJoined = false or :userId is null or not exists (
                             select joined.id from MembresiaComunidad joined
                             where joined.community.id = c.id and joined.user.id = :userId and joined.status = 'ACTIVE'))
                    """)
    Page<CommunitySummaryProjection> search(
            @Param("search") String search,
            @Param("discipline") String discipline,
            @Param("location") String location,
            @Param("level") String level,
            @Param("communityType") String communityType,
            @Param("userId") Long userId,
            @Param("mineOnly") boolean mineOnly,
            @Param("excludeJoined") boolean excludeJoined,
            Pageable pageable);
}