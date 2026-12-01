package com.trackrebels.backend.service;

import org.springframework.core.io.Resource;

public interface AppFileStorage {
    void save(String path, byte[] contents, String contentType);
    Resource load(String path);
}
