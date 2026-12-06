package com.tvu.research.service;

import com.tvu.research.dto.request.CloseRecordRequest;
import com.tvu.research.dto.request.CreateResearchOutputRequest;
import com.tvu.research.dto.request.UpdateResearchOutputRequest;
import com.tvu.research.dto.response.ResearchOutputResponse;
import com.tvu.research.entity.enums.HemisSheet;

import java.util.List;

public interface IQd287HemisService {

    List<ResearchOutputResponse> listOutputs();

    ResearchOutputResponse createOutput(CreateResearchOutputRequest request);

    ResearchOutputResponse updateOutput(Long id, UpdateResearchOutputRequest request);

    ResearchOutputResponse approveOutput(Long id);

    ResearchOutputResponse rejectOutput(Long id, CloseRecordRequest request);

    void deleteOutput(Long id);

    byte[] exportHemisCsv(HemisSheet sheet, Integer year);
}
