package com.interviewprep.common.exception;

import lombok.Getter;
import org.springframework.http.HttpStatus;

/**
 * Base application exception.
 * <p>
 * All domain-specific exceptions extend this class. The
 * {@link GlobalExceptionHandler} maps these to structured API error responses.
 * </p>
 */
@Getter
public class AppException extends RuntimeException {

    private final HttpStatus status;
    private final String errorCode;

    public AppException(HttpStatus status, String errorCode, String message) {
        super(message);
        this.status = status;
        this.errorCode = errorCode;
    }
}
