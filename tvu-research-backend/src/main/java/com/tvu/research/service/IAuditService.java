package com.tvu.research.service;

import com.tvu.research.dto.response.AuditLogResponse;

import java.util.List;

public interface IAuditService {

    void record(String module, String recordCode, String aiProposalSummary, String humanAction);

    void recordSystem(String module, String recordCode, String aiProposalSummary, String humanAction, String actorUsername, String actorLabel);

    List<AuditLogResponse> listRecent();
}
