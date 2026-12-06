package com.tvu.research.dto.request;

import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class ProposalDecisionRequest {

    @Size(max = 1000)
    private String note;
}
