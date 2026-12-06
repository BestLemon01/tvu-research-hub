package com.tvu.research.service;

import com.tvu.research.dto.request.CloseRecordRequest;
import com.tvu.research.dto.request.CreateProjectRequest;
import com.tvu.research.dto.request.ExtensionDecisionRequest;
import com.tvu.research.dto.request.ExtensionRequestDto;
import com.tvu.research.dto.request.ProjectDecisionRequest;
import com.tvu.research.dto.request.UpdateChecklistItemRequest;
import com.tvu.research.dto.request.UpdateProjectRequest;
import com.tvu.research.dto.response.AuditLogResponse;
import com.tvu.research.dto.response.JournalManuscriptResponse;
import com.tvu.research.dto.response.ResearchProjectResponse;

import java.util.List;

public interface IProjectService {

    List<ResearchProjectResponse> listProjects(boolean mineOnly);

    ResearchProjectResponse getProject(Long id);

    ResearchProjectResponse createProject(CreateProjectRequest request);

    ResearchProjectResponse updateProject(Long projectId, UpdateProjectRequest request);

    ResearchProjectResponse updateChecklistItem(Long projectId, String itemCode, UpdateChecklistItemRequest request);

    ResearchProjectResponse advanceStage(Long projectId, String note);

    ResearchProjectResponse advanceStage(Long projectId, ProjectDecisionRequest request);

    ResearchProjectResponse requestRevision(Long projectId, String note);

    ResearchProjectResponse requestExtension(Long projectId, ExtensionRequestDto request);

    ResearchProjectResponse decideExtension(Long projectId, ExtensionDecisionRequest request);

    List<AuditLogResponse> getTimeline(Long projectId);

    JournalManuscriptResponse syncProjectToJournal(Long projectId);

    ResearchProjectResponse rejectProject(Long projectId, CloseRecordRequest request);

    ResearchProjectResponse withdrawProject(Long projectId, CloseRecordRequest request);
}
