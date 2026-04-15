package com.interviewprep.common.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Getter;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;

/**
 * Standard API response envelope used by all controllers.
 * <p>
 * On success: {@code data} is populated, {@code error} is null.<br>
 * On error:   {@code data} is null, {@code error} is populated.<br>
 * {@code meta} is always present.
 * </p>
 *
 * @param <T> the type of the response payload
 */
@Getter
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ApiResponse<T> {

    private final T data;
    private final Meta meta;
    private final ErrorBody error;

    private ApiResponse(T data, Meta meta, ErrorBody error) {
        this.data = data;
        this.meta = meta;
        this.error = error;
    }

    // ---- Factory methods ----

    public static <T> ApiResponse<T> success(T data) {
        return new ApiResponse<>(data, Meta.now(), null);
    }

    public static <T> ApiResponse<T> error(String code, String message) {
        return new ApiResponse<>(null, Meta.now(), new ErrorBody(code, message));
    }

    // ---- Inner types ----

    @Getter
    public static class Meta {
        private final String timestamp;

        private Meta(String timestamp) {
            this.timestamp = timestamp;
        }

        public static Meta now() {
            return new Meta(OffsetDateTime.now(ZoneOffset.UTC).toString());
        }
    }

    @Getter
    public static class ErrorBody {
        private final String code;
        private final String message;

        public ErrorBody(String code, String message) {
            this.code = code;
            this.message = message;
        }
    }
}
