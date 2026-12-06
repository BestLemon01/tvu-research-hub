package com.tvu.research.service;

import com.tvu.research.dto.request.McpRequest;
import com.tvu.research.dto.response.McpResponse;

public interface IMcpService {

    McpResponse handle(McpRequest request);
}
