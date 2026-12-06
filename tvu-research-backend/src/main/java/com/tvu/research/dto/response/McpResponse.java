package com.tvu.research.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.Builder;
import lombok.Getter;

import java.util.Map;

@Getter
@Builder
@JsonInclude(JsonInclude.Include.NON_NULL)
public class McpResponse {

    private final String jsonrpc;
    private final Object id;
    private final Object result;
    private final Map<String, Object> error;

    public static McpResponse ok(Object id, Object result) {
        return McpResponse.builder()
                .jsonrpc("2.0")
                .id(id)
                .result(result)
                .build();
    }

    public static McpResponse error(Object id, int code, String message) {
        return McpResponse.builder()
                .jsonrpc("2.0")
                .id(id)
                .error(Map.of("code", code, "message", message))
                .build();
    }
}
