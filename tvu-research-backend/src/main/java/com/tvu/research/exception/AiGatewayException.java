package com.tvu.research.exception;

import org.springframework.http.HttpStatus;

public class AiGatewayException extends ApiException {

    public AiGatewayException(HttpStatus status, String message) {
        super(status, message);
    }

    public AiGatewayException(HttpStatus status, String message, Throwable cause) {
        super(status, message, cause);
    }
}
