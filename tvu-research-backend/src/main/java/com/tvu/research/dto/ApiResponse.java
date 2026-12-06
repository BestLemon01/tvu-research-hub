package com.tvu.research.dto;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Builder;
import lombok.Getter;

import java.time.Instant;
import java.util.Map;

@Getter
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class ApiResponse<T> {

    private final int status;
    private final boolean success;
    private final String message;
    private final T data;
    private final Map<String, String> validationErrors;
    private final String path;
    private final String requestId;
    private final Instant timestamp;

    public static <T> ApiResponse<T> ok(T data) {
        return ok("Operation completed successfully", data);
    }

    public static <T> ApiResponse<T> ok(String message, T data) {
        return ApiResponse.<T>builder()
                .status(200)
                .success(true)
                .message(message)
                .data(data)
                .timestamp(Instant.now())
                .build();
    }

    public static <T> ApiResponse<T> created(String message, T data) {
        return ApiResponse.<T>builder()
                .status(201)
                .success(true)
                .message(message)
                .data(data)
                .timestamp(Instant.now())
                .build();
    }

    public static ApiResponse<Void> error(
            int status,
            String message,
            String path,
            String requestId,
            Map<String, String> validationErrors
    ) {
        return ApiResponse.<Void>builder()
                .status(status)
                .success(false)
                .message(message)
                .path(path)
                .requestId(requestId)
                .validationErrors(validationErrors)
                .timestamp(Instant.now())
                .build();
    }
}
