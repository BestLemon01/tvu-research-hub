package com.tvu.research.service.impl;

import com.tvu.research.dto.request.AiAnalyzeRequest;
import com.tvu.research.dto.request.McpRequest;
import com.tvu.research.dto.response.AiAnalysisResponse;
import com.tvu.research.dto.response.McpResponse;
import com.tvu.research.entity.JournalManuscriptEntity;
import com.tvu.research.entity.ReviewerEntity;
import com.tvu.research.entity.enums.UserRole;
import com.tvu.research.exception.ResourceNotFoundException;
import com.tvu.research.repository.JournalManuscriptRepository;
import com.tvu.research.repository.ReviewerRepository;
import com.tvu.research.security.SecurityUtils;
import com.tvu.research.service.IAiOrchestratorService;
import com.tvu.research.service.ICrossrefService;
import com.tvu.research.service.IMcpService;
import com.tvu.research.util.CoiCheckerUtil;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class McpServiceImpl implements IMcpService {

    private final ICrossrefService crossrefService;
    private final IAiOrchestratorService aiOrchestratorService;
    private final JournalManuscriptRepository manuscriptRepository;
    private final ReviewerRepository reviewerRepository;

    @Override
    public McpResponse handle(McpRequest request) {
        String method = request.getMethod();
        return switch (method) {
            case "tools/list" -> McpResponse.ok(request.getId(), Map.of("tools", listTools()));
            case "tools/call" -> handleToolCall(request);
            default -> McpResponse.error(request.getId(), -32601, "Unsupported MCP method: " + method);
        };
    }

    private List<Map<String, Object>> listTools() {
        return List.of(
                Map.of(
                        "name", "crossref.verify_doi",
                        "description", "Validate DOI syntax and verify publication metadata against Crossref REST API (read-only).",
                        "readOnly", true,
                        "inputSchema", Map.of("type", "object", "required", List.of("doi"))
                ),
                Map.of(
                        "name", "journal.check_coi",
                        "description", "Run deterministic Conflict-of-Interest check between a manuscript and a reviewer profile (read-only).",
                        "readOnly", true,
                        "inputSchema", Map.of("type", "object", "required", List.of("manuscriptId", "reviewerId"))
                ),
                Map.of(
                        "name", "qd402.precheck_dry_run",
                        "description", "Run PII-guarded QĐ 402 precheck in dry_run mode, staging a PENDING proposal that requires human confirmation.",
                        "readOnly", true,
                        "requiresHumanConfirm", true,
                        "inputSchema", Map.of("type", "object", "required", List.of("projectId"))
                )
        );
    }

    @SuppressWarnings("unchecked")
    private McpResponse handleToolCall(McpRequest request) {
        Map<String, Object> params = request.getParams() != null ? request.getParams() : Map.of();
        String toolName = String.valueOf(params.getOrDefault("name", ""));
        Map<String, Object> args = params.get("arguments") instanceof Map<?, ?> m
                ? (Map<String, Object>) m
                : Map.of();

        return switch (toolName) {
            case "crossref.verify_doi" -> {
                String doi = String.valueOf(args.getOrDefault("doi", ""));
                yield McpResponse.ok(request.getId(), crossrefService.verifyDoi(doi));
            }
            case "journal.check_coi" -> {
                UserRole role = SecurityUtils.currentUser().getRole();
                if (role != UserRole.JOURNAL_SPECIALIST && role != UserRole.JOURNAL_MANAGER) {
                    throw new AccessDeniedException("Chỉ Chuyên viên hoặc Quản lý Tạp chí mới được gọi công cụ kiểm tra COI.");
                }
                Long msId = toLong(args.get("manuscriptId"));
                Long revId = toLong(args.get("reviewerId"));
                if (msId == null || revId == null) {
                    yield McpResponse.error(request.getId(), -32602, "manuscriptId and reviewerId are required numeric arguments.");
                }
                JournalManuscriptEntity ms = manuscriptRepository.findByIdAndDeletedFalse(msId)
                        .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bản thảo ID=" + msId));
                ReviewerEntity rev = reviewerRepository.findByIdAndDeletedFalse(revId)
                        .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy chuyên gia ID=" + revId));
                CoiCheckerUtil.CoiResult coi = CoiCheckerUtil.evaluate(
                        ms.getAuthors(), ms.getAffiliation(), rev.getName(), rev.getUnit(), rev.isInternalTvu()
                );
                Map<String, Object> out = new LinkedHashMap<>();
                out.put("manuscriptCode", ms.getCode());
                out.put("reviewerName", rev.getName());
                out.put("severity", coi.severity().name());
                out.put("hardBlock", coi.isHardBlock());
                out.put("message", coi.message() != null ? coi.message() : "Độc lập (Hợp lệ)");
                yield McpResponse.ok(request.getId(), out);
            }
            case "qd402.precheck_dry_run" -> {
                UserRole role = SecurityUtils.currentUser().getRole();
                if (role != UserRole.RESEARCH_SPECIALIST && role != UserRole.RESEARCH_MANAGER) {
                    throw new AccessDeniedException("Chỉ Chuyên viên hoặc Quản lý KH&CN mới được gọi công cụ kiểm tra thử QĐ 402.");
                }
                Long projectId = toLong(args.get("projectId"));
                if (projectId == null) {
                    yield McpResponse.error(request.getId(), -32602, "projectId is required.");
                }
                AiAnalyzeRequest analyzeReq = new AiAnalyzeRequest();
                analyzeReq.setTaskType("qd402_review");
                analyzeReq.setTargetId(projectId);
                analyzeReq.setCreateProposal(true);
                AiAnalysisResponse result = aiOrchestratorService.analyze(analyzeReq);
                Map<String, Object> out = new LinkedHashMap<>();
                out.put("dryRun", true);
                out.put("requiresConfirm", true);
                out.put("aiRunId", result.getAiRunId());
                out.put("proposalId", result.getProposalId());
                out.put("proposalStatus", result.getProposalStatus());
                out.put("piiMaskedCount", result.getPiiMaskedCount());
                out.put("structuredJson", result.getStructuredJson());
                yield McpResponse.ok(request.getId(), out);
            }
            default -> McpResponse.error(request.getId(), -32602, "Unknown MCP tool: " + toolName);
        };
    }

    private Long toLong(Object val) {
        if (val instanceof Number n) {
            return n.longValue();
        }
        if (val instanceof String s && !s.isBlank()) {
            try {
                return Long.parseLong(s.trim());
            } catch (NumberFormatException ignored) {
            }
        }
        return null;
    }
}
