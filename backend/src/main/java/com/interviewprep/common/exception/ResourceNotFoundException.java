package com.interviewprep.common.exception;

import org.springframework.http.HttpStatus;

/**
 * Thrown when a requested resource does not exist or does not belong to the current user.
 * Maps to HTTP 404.
 */
public class ResourceNotFoundException extends AppException {

    public ResourceNotFoundException(String resourceType, Long id) {
        super(
            HttpStatus.NOT_FOUND,
            "RESOURCE_NOT_FOUND",
            resourceType + " with id " + id + " not found"
        );
    }
}
