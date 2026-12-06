package com.tvu.research.service;

import com.tvu.research.dto.request.AiAnalyzeRequest;
import com.tvu.research.dto.response.AiAnalysisResponse;
import com.tvu.research.dto.response.AiRunResponse;

import java.util.List;

public interface IAiOrchestratorService {

    AiAnalysisResponse analyze(AiAnalyzeRequest request);

    AiAnalysisResponse getLatestRun(String rawTaskType, Long targetId);

    List<AiRunResponse> listRecentRuns();
}
