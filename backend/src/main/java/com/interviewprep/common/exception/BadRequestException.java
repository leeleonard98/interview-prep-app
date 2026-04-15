package com.interviewprep.common.exception;

import org.springframework.http.HttpStatus;

/**
 * Thrown when the client sends a malformed or semantically invalid request.
 * Maps to HTTP 400.
 */
public class BadRequestException extends AppException {

    public BadRequestException(String message) {
        super(HttpStatus.BAD_REQUEST, "BAD_REQUEST", message);
    }

    public BadRequestException(String errorCode, String message) {
        super(HttpStatus.BAD_REQUEST, errorCode, message);
    }
}
