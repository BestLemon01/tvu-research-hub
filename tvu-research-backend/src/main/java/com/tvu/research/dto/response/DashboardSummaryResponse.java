package com.tvu.research.dto.response;

import lombok.Builder;
import lombok.Getter;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Getter
@Builder
public class DashboardSummaryResponse {

    private final int totalProjects;
    private final int overdueOrSoonProjectsCount;
    private final int totalManuscripts;
    private final int stalledManuscriptsCount;
    private final int linkedProjectsCount;
    private final int totalOutputs;
    private final BigDecimal totalConvertedHours;
    private final long pendingProposalsCount;
    private final long totalAiRuns;
    private final long failedAiRuns;
    private final long totalPiiMasked;
    private final Map<String, Long> projectsByStage;
    private final List<ResearchProjectResponse> overdueOrSoonProjects;
    private final List<JournalManuscriptResponse> stalledManuscripts;
}
