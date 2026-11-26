package com.trackrebels.backend.service;

import org.springframework.core.io.Resource;

public interface CoachEvidenceStorage {
    void save(String path, byte[] contents, String contentType);
    Resource load(String path);
}
