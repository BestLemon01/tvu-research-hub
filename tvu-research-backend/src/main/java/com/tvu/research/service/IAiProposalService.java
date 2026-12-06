package com.tvu.research.service;

import com.tvu.research.dto.response.AiProposalResponse;

import java.util.List;

public interface IAiProposalService {

    List<AiProposalResponse> listProposals();

    AiProposalResponse confirmProposal(Long proposalId, String decisionNote);

    AiProposalResponse rejectProposal(Long proposalId, String decisionNote);
}
