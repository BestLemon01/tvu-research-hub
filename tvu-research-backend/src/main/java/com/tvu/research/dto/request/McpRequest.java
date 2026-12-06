package com.tvu.research.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.util.Map;

@Data
public class McpRequest {

    private String jsonrpc = "2.0";
    private Object id;

    @NotBlank(message = "MCP method không được để trống.")
    private String method;

    private Map<String, Object> params;
}
