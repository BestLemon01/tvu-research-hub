package com.tvu.research.controller;

import com.tvu.research.security.RoleConstants;
import com.tvu.research.security.SecurityUtils;
import com.tvu.research.service.impl.RealtimeEventService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("/api/v1/events")
@RequiredArgsConstructor
@Tag(name = "Realtime Events", description = "Authenticated Server-Sent Events stream for cross-account realtime synchronization")
public class RealtimeEventController {

    private final RealtimeEventService realtimeEventService;

    @Operation(summary = "Subscribe to real-time domain mutation events (SSE)")
    @PreAuthorize(RoleConstants.HAS_ANY_ROLE)
    @GetMapping(value = "/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter stream() {
        var current = SecurityUtils.currentUser();
        return realtimeEventService.subscribe(current.getUsername(), current.getRole(), current.getTokenVersion());
    }
}
