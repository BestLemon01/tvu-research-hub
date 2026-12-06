package com.tvu.research.service;

import com.tvu.research.dto.request.AssignReviewerRequest;
import com.tvu.research.dto.request.CloseRecordRequest;
import com.tvu.research.dto.request.CreateManuscriptRequest;
import com.tvu.research.dto.request.PublishDoiRequest;
import com.tvu.research.dto.request.UpdateManuscriptRequest;
import com.tvu.research.dto.request.UpdateManuscriptStepRequest;
import com.tvu.research.dto.request.UpsertReviewerRequest;
import com.tvu.research.dto.response.JournalManuscriptResponse;
import com.tvu.research.dto.response.ReviewerResponse;

import java.util.List;

public interface IJournalService {

    List<JournalManuscriptResponse> listManuscripts();

    List<ReviewerResponse> listReviewers();

    JournalManuscriptResponse createManuscript(CreateManuscriptRequest request);

    JournalManuscriptResponse updateManuscript(Long manuscriptId, UpdateManuscriptRequest request);

    JournalManuscriptResponse updateStep(Long manuscriptId, UpdateManuscriptStepRequest request);

    JournalManuscriptResponse assignReviewer(Long manuscriptId, AssignReviewerRequest request);

    JournalManuscriptResponse publishAndSyncDoi(Long manuscriptId, PublishDoiRequest request);

    JournalManuscriptResponse rejectManuscript(Long manuscriptId, CloseRecordRequest request);

    JournalManuscriptResponse withdrawManuscript(Long manuscriptId, CloseRecordRequest request);

    ReviewerResponse createReviewer(UpsertReviewerRequest request);

    ReviewerResponse updateReviewer(Long reviewerId, UpsertReviewerRequest request);

    void deleteReviewer(Long reviewerId);
}
