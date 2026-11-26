package com.trackrebels.backend.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.trackrebels.backend.entity.User;

public interface UserRepository extends JpaRepository<User, Long> {

    // Busca un usuario por su correo electrónico único.
    Optional<User> findByEmail(String email);
    Optional<User> findByAuthUserId(String authUserId);
}
