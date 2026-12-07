import type {
  ActiveNavSection,
  AdminUserRecord,
  AiProposalRecord,
  AiRunRecord,
  AttachmentEntityType,
  AttachmentRecord,
  CrossrefVerificationResult,
  DashboardSummary,
  HealthStatus,
  HumanDecisionLog,
  JournalManuscript,
  JournalStepIndex,
  McpRpcResponse,
  RecordLifecycleStatus,
  ResearchOutputRecord,
  ResearchProject,
  ReviewerProfile,
  RolePermissions,
  SimulatedAccount,
  UserRoleKey,
} from '../types/academic';

import { getSandboxHandlers } from './sandboxBridge';

const TOKEN_STORAGE_KEY = 'tvu_research_jwt';
const API_BASE_URL = ((import.meta.env?.VITE_API_BASE_URL as string | undefined) || '').replace(/\/+$/, '');

export function buildApiUrl(path: string): string {
  return API_BASE_URL ? `${API_BASE_URL}${path}` : path;
}

let unauthorizedHandler: ((reason?: string) => void) | null = null;

export function setUnauthorizedHandler(handler: (reason?: string) => void) {
  unauthorizedHandler = handler;
}

export function triggerSessionRevoked(reason?: string) {
  setStoredToken(null);
  unauthorizedHandler?.(reason);
}

export function handleUnauthorizedResponse(
  status: number,
  path?: string,
  reason?: string,
): boolean {
  if (status === 401 && path !== '/api/v1/auth/login') {
    setStoredToken(null);
    unauthorizedHandler?.(reason);
    return true;
  }
  return false;
}

export function getStoredToken(): string | null {
  return sessionStorage.getItem(TOKEN_STORAGE_KEY);
}

export function setStoredToken(token: string | null) {
  if (token) {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  } else {
    sessionStorage.removeItem(TOKEN_STORAGE_KEY);
  }
}

interface ApiEnvelope<T> {
  status: number;
  success: boolean;
  message: string;
  data: T;
  requestId?: string;
}

async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  if (!(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(buildApiUrl(path), { ...options, headers });
  const json = (await res.json().catch(() => null)) as ApiEnvelope<T> | null;

  handleUnauthorizedResponse(res.status, path, json?.message);

  if (!res.ok) {
    throw new Error(json?.message || `Yêu cầu thất bại (HTTP ${res.status}).`);
  }
  return (json && 'data' in json ? json.data : json) as T;
}

function mapUserProfile(raw: Record<string, unknown>): SimulatedAccount {
  return {
    id: String(raw.id),
    username: String(raw.username ?? ''),
    lecturerCode: String(raw.lecturerCode ?? ''),
    role: String(raw.roleKey ?? 'pi') as UserRoleKey,
    roleLabel: String(raw.roleLabel ?? ''),
    fullName: String(raw.fullName ?? ''),
    title: String(raw.title ?? ''),
    unit: String(raw.unit ?? ''),
    defaultNav: String(raw.defaultNav ?? 'qd402') as ActiveNavSection,
    allowedNavs: (raw.allowedNavs as ActiveNavSection[]) ?? ['qd402', 'user_guide'],
    permissions: raw.permissions as RolePermissions,
  };
}

function mapProject(raw: Record<string, unknown>): ResearchProject {
  return {
    id: String(raw.id),
    code: String(raw.code),
    title: String(raw.title),
    principalInvestigator: String(raw.principalInvestigator),
    ownerUsername: raw.ownerUsername ? String(raw.ownerUsername) : undefined,
    unit: String(raw.unit),
    field: String(raw.field),
    stage: raw.stage as ResearchProject['stage'],
    startDate: String(raw.startDate),
    deadlineDate: String(raw.deadlineDate),
    daysUntilDeadline: Number(raw.daysUntilDeadline ?? 0),
    budgetMillions: Number(raw.budgetMillions ?? 0),
    expectedOutputs: (raw.expectedOutputs as string[]) ?? [],
    abstract: String(raw.abstractText ?? ''),
    keywords: (raw.keywords as string[]) ?? [],
    rawDossierText: String(raw.rawDossierText ?? ''),
    checklist: (raw.checklist as ResearchProject['checklist']) ?? [],
    linkedManuscriptId: raw.linkedManuscriptId != null ? String(raw.linkedManuscriptId) : undefined,
    eligibleForJournalSync: Boolean(raw.eligibleForJournalSync),
    publishedDoi: raw.publishedDoi ? String(raw.publishedDoi) : undefined,
    publishedCitation: raw.publishedCitation ? String(raw.publishedCitation) : undefined,
    humanApprovalNote: raw.humanApprovalNote ? String(raw.humanApprovalNote) : undefined,
    lifecycleStatus: (raw.lifecycleStatus as RecordLifecycleStatus | undefined) ?? 'ACTIVE',
    lifecycleStatusLabel: raw.lifecycleStatusLabel ? String(raw.lifecycleStatusLabel) : 'Đang xử lý',
    closureReason: raw.closureReason ? String(raw.closureReason) : undefined,
    extensionRequestedDate: raw.extensionRequestedDate ? String(raw.extensionRequestedDate) : undefined,
    extensionReason: raw.extensionReason ? String(raw.extensionReason) : undefined,
    extensionStatus: (raw.extensionStatus as ResearchProject['extensionStatus']) ?? 'NONE',
    extensionCount: Number(raw.extensionCount ?? 0),
    acceptanceGrade: raw.acceptanceGrade ? String(raw.acceptanceGrade) : undefined,
    councilDecisionCode: raw.councilDecisionCode ? String(raw.councilDecisionCode) : undefined,
  };
}

function mapManuscript(raw: Record<string, unknown>): JournalManuscript {
  return {
    id: String(raw.id),
    code: String(raw.code),
    titleVi: String(raw.titleVi),
    titleEn: String(raw.titleEn ?? ''),
    authors: String(raw.authors),
    correspondingAuthor: String(raw.correspondingAuthor),
    ownerUsername: raw.ownerUsername ? String(raw.ownerUsername) : undefined,
    affiliation: String(raw.affiliation),
    field: String(raw.field),
    step: Number(raw.step) as JournalStepIndex,
    submittedDate: String(raw.submittedDate),
    daysInCurrentStep: Number(raw.daysInCurrentStep ?? 0),
    similarityPercent: raw.similarityPercent != null ? Number(raw.similarityPercent) : null,
    abstractVi: String(raw.abstractVi ?? ''),
    keywords: (raw.keywords as string[]) ?? [],
    rawManuscriptText: String(raw.rawManuscriptText ?? ''),
    assignedReviewers: (raw.assignedReviewers as string[]) ?? [],
    linkedProjectCode: raw.linkedProjectCode ? String(raw.linkedProjectCode) : undefined,
    doi: raw.doi ? String(raw.doi) : undefined,
    volumeIssue: raw.volumeIssue ? String(raw.volumeIssue) : undefined,
    publicationYear: raw.publicationYear != null ? Number(raw.publicationYear) : undefined,
    syncedToProject: Boolean(raw.syncedToProject),
    lifecycleStatus: (raw.lifecycleStatus as RecordLifecycleStatus | undefined) ?? 'ACTIVE',
    lifecycleStatusLabel: raw.lifecycleStatusLabel ? String(raw.lifecycleStatusLabel) : 'Đang xử lý',
    closureReason: raw.closureReason ? String(raw.closureReason) : undefined,
    reviewRound: Number(raw.reviewRound ?? 1),
    reviewRecommendation: raw.reviewRecommendation ? String(raw.reviewRecommendation) : undefined,
    blindedReviewSummary: raw.blindedReviewSummary ? String(raw.blindedReviewSummary) : undefined,
    authorRevisionResponse: raw.authorRevisionResponse ? String(raw.authorRevisionResponse) : undefined,
  };
}

function mapReviewer(raw: Record<string, unknown>): ReviewerProfile {
  return {
    id: String(raw.id),
    name: String(raw.name),
    academicTitle: String(raw.academicTitle),
    affiliation: String(raw.affiliation),
    isInternalTVU: Boolean(raw.isInternalTVU ?? raw.internalTVU),
    unit: String(raw.unit),
    narrowSpecialties: (raw.narrowSpecialties as string[]) ?? [],
    keywords: (raw.keywords as string[]) ?? [],
    activeReviews: Number(raw.activeReviews ?? 0),
  };
}

function mapOutput(raw: Record<string, unknown>): ResearchOutputRecord {
  return {
    id: String(raw.id),
    lecturerName: String(raw.lecturerName),
    lecturerCode: String(raw.lecturerCode),
    ownerUsername: raw.ownerUsername ? String(raw.ownerUsername) : undefined,
    unit: String(raw.unit),
    title: String(raw.title),
    category: raw.category as ResearchOutputRecord['category'],
    baseHours: Number(raw.baseHours ?? 0),
    totalAuthors: Number(raw.totalAuthors ?? 1),
    role: raw.role as ResearchOutputRecord['role'],
    convertedHours: Number(raw.convertedHours ?? 0),
    year: Number(raw.year ?? 2026),
    evidenceCode: String(raw.evidenceCode ?? ''),
    hemisSheet: raw.hemisSheet as 'NV' | 'BBKH',
    sourceOrigin: raw.sourceOrigin as ResearchOutputRecord['sourceOrigin'],
    status: raw.status as ResearchOutputRecord['status'],
    reviewNote: raw.reviewNote ? String(raw.reviewNote) : undefined,
  };
}

function mapAdminUser(r: Record<string, unknown>): AdminUserRecord {
  return {
    id: String(r.id),
    username: String(r.username),
    fullName: String(r.fullName),
    title: String(r.title ?? ''),
    unit: String(r.unit ?? ''),
    lecturerCode: String(r.lecturerCode ?? ''),
    role: String(r.role) as AdminUserRecord['role'],
    roleLabel: String(r.roleLabel ?? ''),
    active: Boolean(r.active),
    tokenVersion: Number(r.tokenVersion ?? 0),
    createdAt: r.createdAt ? String(r.createdAt) : undefined,
  };
}

function mapAttachment(r: Record<string, unknown>): AttachmentRecord {
  return {
    id: String(r.id),
    entityType: String(r.entityType) as AttachmentEntityType,
    entityId: String(r.entityId),
    originalFilename: String(r.originalFilename),
    contentType: String(r.contentType),
    sizeBytes: Number(r.sizeBytes ?? 0),
    storageProvider: String(r.storageProvider ?? 'LOCAL'),
    uploadedBy: String(r.uploadedBy ?? ''),
    uploadedAt: r.uploadedAt ? String(r.uploadedAt) : undefined,
  };
}

function mapAiProposal(r: Record<string, unknown>): AiProposalRecord {
  return {
    id: String(r.id),
    aiRunId: String(r.aiRunId),
    proposalType: String(r.proposalType),
    targetModule: String(r.targetModule),
    targetId: String(r.targetId),
    targetCode: String(r.targetCode),
    summary: String(r.summary),
    payloadJson: String(r.payloadJson ?? '{}'),
    status: r.status as AiProposalRecord['status'],
    createdBy: String(r.createdBy),
    decidedBy: r.decidedBy ? String(r.decidedBy) : undefined,
    decidedAt: r.decidedAt ? String(r.decidedAt) : undefined,
    decisionNote: r.decisionNote ? String(r.decisionNote) : undefined,
    createdAt: String(r.createdAt),
  };
}

function mapAuditLog(raw: Record<string, unknown>): HumanDecisionLog {
  return {
    id: String(raw.id),
    timestamp: String(raw.timestamp),
    module: String(raw.module),
    recordCode: String(raw.recordCode),
    aiProposalSummary: String(raw.aiProposalSummary),
    humanAction: String(raw.humanAction),
    actor: String(raw.actor),
    requestId: raw.requestId ? String(raw.requestId) : undefined,
  };
}

export const apiClient = {
  async getHealth(): Promise<HealthStatus> {
    return apiRequest<HealthStatus>('/api/v1/health');
  },

  async getDashboardSummary(): Promise<DashboardSummary> {
    const raw = await apiRequest<Record<string, unknown>>('/api/v1/dashboard/summary');
    return {
      totalProjects: Number(raw.totalProjects ?? 0),
      overdueOrSoonProjectsCount: Number(raw.overdueOrSoonProjectsCount ?? 0),
      totalManuscripts: Number(raw.totalManuscripts ?? 0),
      stalledManuscriptsCount: Number(raw.stalledManuscriptsCount ?? 0),
      linkedProjectsCount: Number(raw.linkedProjectsCount ?? 0),
      totalOutputs: Number(raw.totalOutputs ?? 0),
      totalConvertedHours: Number(raw.totalConvertedHours ?? 0),
      pendingProposalsCount: Number(raw.pendingProposalsCount ?? 0),
      totalAiRuns: Number(raw.totalAiRuns ?? 0),
      failedAiRuns: Number(raw.failedAiRuns ?? 0),
      totalPiiMasked: Number(raw.totalPiiMasked ?? 0),
      projectsByStage: (raw.projectsByStage as Record<string, number>) ?? {},
      overdueOrSoonProjects: ((raw.overdueOrSoonProjects as Record<string, unknown>[]) ?? []).map(mapProject),
      stalledManuscripts: ((raw.stalledManuscripts as Record<string, unknown>[]) ?? []).map(mapManuscript),
    };
  },

  async login(username: string, password: string): Promise<{ token: string; user: SimulatedAccount }> {
    const data = await apiRequest<{ token: string; user: Record<string, unknown> }>(
      '/api/v1/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      },
    );
    setStoredToken(data.token);
    return { token: data.token, user: mapUserProfile(data.user) };
  },

  async register(payload: {
    username: string;
    password: string;
    fullName: string;
    unit: string;
    title?: string;
    lecturerCode?: string;
  }): Promise<SimulatedAccount> {
    const raw = await apiRequest<Record<string, unknown>>('/api/v1/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return mapUserProfile(raw);
  },

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    await apiRequest<void>('/api/v1/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  async getMe(): Promise<SimulatedAccount> {
    const raw = await apiRequest<Record<string, unknown>>('/api/v1/auth/me');
    return mapUserProfile(raw);
  },

  async listProjects(mineOnly = false): Promise<ResearchProject[]> {
    const rows = await apiRequest<Record<string, unknown>[]>(
      `/api/v1/research-projects?mineOnly=${mineOnly}`,
    );
    return rows.map(mapProject);
  },

  async createProject(payload: {
    title: string;
    principalInvestigator: string;
    unit: string;
    field: string;
    budgetMillions: number;
    startDate?: string;
    deadlineDate?: string;
    abstractText?: string;
    rawDossierText?: string;
  }): Promise<ResearchProject> {
    const raw = await apiRequest<Record<string, unknown>>('/api/v1/research-projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return mapProject(raw);
  },

  async updateProject(
    projectId: string,
    payload: { title?: string; field?: string; budgetMillions?: number; deadlineDate?: string; rawDossierText?: string },
  ): Promise<ResearchProject> {
    const raw = await apiRequest<Record<string, unknown>>(`/api/v1/research-projects/${projectId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return mapProject(raw);
  },

  async updateChecklistItem(
    projectId: string,
    itemCode: string,
    status: string,
    note?: string,
  ): Promise<ResearchProject> {
    const raw = await apiRequest<Record<string, unknown>>(
      `/api/v1/research-projects/${projectId}/checklist/${encodeURIComponent(itemCode)}`,
      {
        method: 'PATCH',
        body: JSON.stringify({ status, note }),
      },
    );
    return mapProject(raw);
  },

  async advanceProjectStage(
    projectId: string,
    note: string,
    options?: { acceptanceGrade?: string; councilDecisionCode?: string },
  ): Promise<ResearchProject> {
    const raw = await apiRequest<Record<string, unknown>>(
      `/api/v1/research-projects/${projectId}/advance-stage`,
      {
        method: 'POST',
        body: JSON.stringify({
          note,
          acceptanceGrade: options?.acceptanceGrade,
          councilDecisionCode: options?.councilDecisionCode,
        }),
      },
    );
    return mapProject(raw);
  },

  async requestProjectExtension(
    projectId: string,
    requestedDeadlineDate: string,
    reason: string,
  ): Promise<ResearchProject> {
    const raw = await apiRequest<Record<string, unknown>>(
      `/api/v1/research-projects/${projectId}/request-extension`,
      {
        method: 'POST',
        body: JSON.stringify({ requestedDeadlineDate, reason }),
      },
    );
    return mapProject(raw);
  },

  async decideProjectExtension(
    projectId: string,
    approve: boolean,
    note?: string,
  ): Promise<ResearchProject> {
    const raw = await apiRequest<Record<string, unknown>>(
      `/api/v1/research-projects/${projectId}/decide-extension`,
      {
        method: 'POST',
        body: JSON.stringify({ approve, note: note || '' }),
      },
    );
    return mapProject(raw);
  },

  async getProjectTimeline(projectId: string): Promise<HumanDecisionLog[]> {
    const sandbox = getSandboxHandlers();
    if (sandbox?.getTimeline) return sandbox.getTimeline('PROJECT', projectId);
    const rows = await apiRequest<Record<string, unknown>[]>(
      `/api/v1/research-projects/${projectId}/timeline`,
    );
    return rows.map(mapAuditLog);
  },

  async requestProjectRevision(projectId: string, note: string): Promise<ResearchProject> {
    const raw = await apiRequest<Record<string, unknown>>(
      `/api/v1/research-projects/${projectId}/request-revision`,
      {
        method: 'POST',
        body: JSON.stringify({ note }),
      },
    );
    return mapProject(raw);
  },

  async syncProjectToJournal(projectId: string): Promise<JournalManuscript> {
    const raw = await apiRequest<Record<string, unknown>>(
      `/api/v1/research-projects/${projectId}/sync-to-journal`,
      { method: 'POST' },
    );
    return mapManuscript(raw);
  },

  async rejectProject(projectId: string, reason: string): Promise<ResearchProject> {
    const raw = await apiRequest<Record<string, unknown>>(
      `/api/v1/research-projects/${projectId}/reject`,
      { method: 'POST', body: JSON.stringify({ reason }) },
    );
    return mapProject(raw);
  },

  async withdrawProject(projectId: string, reason: string): Promise<ResearchProject> {
    const raw = await apiRequest<Record<string, unknown>>(
      `/api/v1/research-projects/${projectId}/withdraw`,
      { method: 'POST', body: JSON.stringify({ reason }) },
    );
    return mapProject(raw);
  },

  async listManuscripts(): Promise<JournalManuscript[]> {
    const rows = await apiRequest<Record<string, unknown>[]>('/api/v1/manuscripts');
    return rows.map(mapManuscript);
  },

  async listReviewers(): Promise<ReviewerProfile[]> {
    const rows = await apiRequest<Record<string, unknown>[]>('/api/v1/reviewers');
    return rows.map(mapReviewer);
  },

  async createManuscript(payload: {
    titleVi: string;
    titleEn?: string;
    authors: string;
    affiliation: string;
    field?: string;
    rawManuscriptText?: string;
  }): Promise<JournalManuscript> {
    const raw = await apiRequest<Record<string, unknown>>('/api/v1/manuscripts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return mapManuscript(raw);
  },

  async updateManuscript(
    manuscriptId: string,
    payload: {
      titleVi?: string;
      titleEn?: string;
      authors?: string;
      affiliation?: string;
      field?: string;
      abstractVi?: string;
      similarityPercent?: number;
      rawManuscriptText?: string;
      authorRevisionResponse?: string;
    },
  ): Promise<JournalManuscript> {
    const raw = await apiRequest<Record<string, unknown>>(`/api/v1/manuscripts/${manuscriptId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return mapManuscript(raw);
  },

  async updateManuscriptStep(manuscriptId: string, nextStep: JournalStepIndex): Promise<JournalManuscript> {
    const raw = await apiRequest<Record<string, unknown>>(
      `/api/v1/manuscripts/${manuscriptId}/step`,
      {
        method: 'PATCH',
        body: JSON.stringify({ nextStep }),
      },
    );
    return mapManuscript(raw);
  },

  async assignReviewer(
    manuscriptId: string,
    reviewerId: string,
    acknowledgeCoiWarning = false,
  ): Promise<JournalManuscript> {
    const raw = await apiRequest<Record<string, unknown>>(
      `/api/v1/manuscripts/${manuscriptId}/assign-reviewer`,
      {
        method: 'POST',
        body: JSON.stringify({ reviewerId: Number(reviewerId), acknowledgeCoiWarning }),
      },
    );
    return mapManuscript(raw);
  },

  async unassignReviewer(manuscriptId: string, reviewerId: string): Promise<JournalManuscript> {
    const raw = await apiRequest<Record<string, unknown>>(
      `/api/v1/manuscripts/${manuscriptId}/reviewers/${reviewerId}`,
      { method: 'DELETE' },
    );
    return mapManuscript(raw);
  },

  async saveReviewSynthesis(
    manuscriptId: string,
    payload: { recommendation: string; blindedSummary: string; startNextRound?: boolean },
  ): Promise<JournalManuscript> {
    const raw = await apiRequest<Record<string, unknown>>(
      `/api/v1/manuscripts/${manuscriptId}/review-synthesis`,
      {
        method: 'POST',
        body: JSON.stringify({
          recommendation: payload.recommendation,
          blindedSummary: payload.blindedSummary,
          startNextRound: Boolean(payload.startNextRound),
        }),
      },
    );
    return mapManuscript(raw);
  },

  async getManuscriptTimeline(manuscriptId: string): Promise<HumanDecisionLog[]> {
    const sandbox = getSandboxHandlers();
    if (sandbox?.getTimeline) return sandbox.getTimeline('MANUSCRIPT', manuscriptId);
    const rows = await apiRequest<Record<string, unknown>[]>(
      `/api/v1/manuscripts/${manuscriptId}/timeline`,
    );
    return rows.map(mapAuditLog);
  },

  async publishDoi(
    manuscriptId: string,
    doi: string,
    volumeIssue: string,
    publicationYear: number,
  ): Promise<JournalManuscript> {
    const raw = await apiRequest<Record<string, unknown>>(
      `/api/v1/manuscripts/${manuscriptId}/publish-doi`,
      {
        method: 'POST',
        body: JSON.stringify({ doi, volumeIssue, publicationYear }),
      },
    );
    return mapManuscript(raw);
  },

  async verifyDoi(doi: string): Promise<CrossrefVerificationResult> {
    const sandbox = getSandboxHandlers();
    if (sandbox) return sandbox.verifyDoi(doi);
    return apiRequest<CrossrefVerificationResult>(
      `/api/v1/manuscripts/verify-doi?doi=${encodeURIComponent(doi)}`,
    );
  },

  async rejectManuscript(manuscriptId: string, reason: string): Promise<JournalManuscript> {
    const raw = await apiRequest<Record<string, unknown>>(
      `/api/v1/manuscripts/${manuscriptId}/reject`,
      { method: 'POST', body: JSON.stringify({ reason }) },
    );
    return mapManuscript(raw);
  },

  async withdrawManuscript(manuscriptId: string, reason: string): Promise<JournalManuscript> {
    const raw = await apiRequest<Record<string, unknown>>(
      `/api/v1/manuscripts/${manuscriptId}/withdraw`,
      { method: 'POST', body: JSON.stringify({ reason }) },
    );
    return mapManuscript(raw);
  },

  async createReviewer(payload: {
    name: string;
    academicTitle: string;
    affiliation: string;
    internalTvu: boolean;
    unit: string;
    narrowSpecialties: string[];
    keywords: string[];
  }): Promise<ReviewerProfile> {
    const raw = await apiRequest<Record<string, unknown>>('/api/v1/reviewers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return mapReviewer(raw);
  },

  async updateReviewer(
    reviewerId: string,
    payload: {
      name: string;
      academicTitle: string;
      affiliation: string;
      internalTvu: boolean;
      unit: string;
      narrowSpecialties: string[];
      keywords: string[];
    },
  ): Promise<ReviewerProfile> {
    const raw = await apiRequest<Record<string, unknown>>(`/api/v1/reviewers/${reviewerId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return mapReviewer(raw);
  },

  async deleteReviewer(reviewerId: string): Promise<void> {
    await apiRequest<void>(`/api/v1/reviewers/${reviewerId}`, { method: 'DELETE' });
  },

  async listAdminUsers(): Promise<AdminUserRecord[]> {
    const sandbox = getSandboxHandlers();
    if (sandbox?.listAdminUsers) return sandbox.listAdminUsers();
    const rows = await apiRequest<Record<string, unknown>[]>('/api/v1/admin/users');
    return rows.map(mapAdminUser);
  },

  async createAdminUser(payload: {
    username: string;
    password: string;
    fullName: string;
    title?: string;
    unit: string;
    lecturerCode?: string;
    role: AdminUserRecord['role'];
  }): Promise<AdminUserRecord> {
    const sandbox = getSandboxHandlers();
    if (sandbox?.createAdminUser) return sandbox.createAdminUser(payload);
    const r = await apiRequest<Record<string, unknown>>('/api/v1/admin/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return mapAdminUser(r);
  },

  async updateAdminUser(
    userId: string,
    payload: { fullName?: string; title?: string; unit?: string; role?: AdminUserRecord['role']; active?: boolean },
  ): Promise<AdminUserRecord> {
    const sandbox = getSandboxHandlers();
    if (sandbox?.updateAdminUser) return sandbox.updateAdminUser(userId, payload);
    const r = await apiRequest<Record<string, unknown>>(`/api/v1/admin/users/${userId}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return mapAdminUser(r);
  },

  async resetAdminUserPassword(userId: string, newPassword: string): Promise<AdminUserRecord> {
    const sandbox = getSandboxHandlers();
    if (sandbox?.resetAdminUserPassword) return sandbox.resetAdminUserPassword(userId, newPassword);
    const r = await apiRequest<Record<string, unknown>>(`/api/v1/admin/users/${userId}/reset-password`, {
      method: 'POST',
      body: JSON.stringify({ newPassword }),
    });
    return mapAdminUser(r);
  },

  async listAttachments(entityType: AttachmentEntityType, entityId: string): Promise<AttachmentRecord[]> {
    const sandbox = getSandboxHandlers();
    if (sandbox?.listAttachments) return sandbox.listAttachments(entityType, entityId);
    const rows = await apiRequest<Record<string, unknown>[]>(
      `/api/v1/attachments?entityType=${encodeURIComponent(entityType)}&entityId=${encodeURIComponent(entityId)}`,
    );
    return rows.map(mapAttachment);
  },

  async uploadAttachment(
    entityType: AttachmentEntityType,
    entityId: string,
    file: File,
  ): Promise<AttachmentRecord> {
    const sandbox = getSandboxHandlers();
    if (sandbox?.uploadAttachment) return sandbox.uploadAttachment(entityType, entityId, file);
    const form = new FormData();
    form.append('entityType', entityType);
    form.append('entityId', entityId);
    form.append('file', file);
    const r = await apiRequest<Record<string, unknown>>('/api/v1/attachments', {
      method: 'POST',
      body: form,
    });
    return mapAttachment(r);
  },

  async downloadAttachment(attachmentId: string, filename: string): Promise<void> {
    const sandbox = getSandboxHandlers();
    if (sandbox?.downloadAttachment) return sandbox.downloadAttachment(attachmentId, filename);
    const token = getStoredToken();
    const path = `/api/v1/attachments/${attachmentId}/download`;
    const res = await fetch(buildApiUrl(path), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    handleUnauthorizedResponse(res.status, path);
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.message || `Tải tệp thất bại (HTTP ${res.status}).`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  async deleteAttachment(attachmentId: string): Promise<void> {
    const sandbox = getSandboxHandlers();
    if (sandbox?.deleteAttachment) return sandbox.deleteAttachment(attachmentId);
    await apiRequest<void>(`/api/v1/attachments/${attachmentId}`, { method: 'DELETE' });
  },

  async listOutputs(): Promise<ResearchOutputRecord[]> {
    const rows = await apiRequest<Record<string, unknown>[]>('/api/v1/research-outputs');
    return rows.map(mapOutput);
  },

  async createOutput(payload: {
    lecturerName: string;
    lecturerCode: string;
    unit: string;
    title: string;
    category: string;
    totalAuthors: number;
    role: string;
    year: number;
    evidenceCode: string;
  }): Promise<ResearchOutputRecord> {
    const raw = await apiRequest<Record<string, unknown>>('/api/v1/research-outputs', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return mapOutput(raw);
  },

  async updateOutput(
    outputId: string,
    payload: {
      title?: string;
      category?: string;
      totalAuthors?: number;
      role?: string;
      year?: number;
      evidenceCode?: string;
    },
  ): Promise<ResearchOutputRecord> {
    const raw = await apiRequest<Record<string, unknown>>(`/api/v1/research-outputs/${outputId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
    return mapOutput(raw);
  },

  async approveOutput(outputId: string): Promise<ResearchOutputRecord> {
    const raw = await apiRequest<Record<string, unknown>>(
      `/api/v1/research-outputs/${outputId}/approve`,
      { method: 'POST' },
    );
    return mapOutput(raw);
  },

  async rejectOutput(outputId: string, reason: string): Promise<ResearchOutputRecord> {
    const raw = await apiRequest<Record<string, unknown>>(
      `/api/v1/research-outputs/${outputId}/reject`,
      { method: 'POST', body: JSON.stringify({ reason }) },
    );
    return mapOutput(raw);
  },

  async deleteOutput(outputId: string): Promise<void> {
    await apiRequest<void>(`/api/v1/research-outputs/${outputId}`, { method: 'DELETE' });
  },

  async downloadHemisCsv(sheet: 'NV' | 'BBKH', year?: number): Promise<void> {
    const sandbox = getSandboxHandlers();
    if (sandbox) return sandbox.downloadHemisCsv(sheet, year);
    const token = getStoredToken();
    const params = new URLSearchParams({ sheet });
    if (year) params.set('year', String(year));
    const path = `/api/v1/research-outputs/export-csv?${params.toString()}`;
    const res = await fetch(buildApiUrl(path), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    handleUnauthorizedResponse(res.status, path);
    if (!res.ok) {
      const err = await res.json().catch(() => null);
      throw new Error(err?.message || `Xuất CSV thất bại (HTTP ${res.status}).`);
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `HEMIS_TVU_Sheet_${sheet}_${year ?? new Date().getFullYear()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  async listAuditLogs(): Promise<HumanDecisionLog[]> {
    const rows = await apiRequest<Record<string, unknown>[]>('/api/v1/audit-logs');
    return rows.map(mapAuditLog);
  },

  async listAiRuns(): Promise<AiRunRecord[]> {
    const rows = await apiRequest<Record<string, unknown>[]>('/api/v1/ai/runs');
    return rows.map((r) => ({
      id: String(r.id),
      taskType: String(r.taskType),
      promptVersion: String(r.promptVersion),
      targetRecordCode: r.targetRecordCode ? String(r.targetRecordCode) : undefined,
      actorUsername: String(r.actorUsername),
      providerMode: String(r.providerMode),
      modelId: String(r.modelId),
      piiMaskedCount: Number(r.piiMaskedCount ?? 0),
      promptInjectionDetected: Boolean(r.promptInjectionDetected),
      status: r.status as 'SUCCESS' | 'FAILED',
      latencyMs: Number(r.latencyMs ?? 0),
      errorMessage: r.errorMessage ? String(r.errorMessage) : undefined,
      requestId: r.requestId ? String(r.requestId) : undefined,
      createdAt: String(r.createdAt),
    }));
  },

  async listAiProposals(): Promise<AiProposalRecord[]> {
    const rows = await apiRequest<Record<string, unknown>[]>('/api/v1/ai-proposals');
    return rows.map(mapAiProposal);
  },

  async confirmProposal(proposalId: string, note?: string): Promise<AiProposalRecord> {
    const r = await apiRequest<Record<string, unknown>>(`/api/v1/ai-proposals/${proposalId}/confirm`, {
      method: 'POST',
      body: JSON.stringify({ note: note || '' }),
    });
    return mapAiProposal(r);
  },

  async rejectProposal(proposalId: string, note?: string): Promise<AiProposalRecord> {
    const r = await apiRequest<Record<string, unknown>>(`/api/v1/ai-proposals/${proposalId}/reject`, {
      method: 'POST',
      body: JSON.stringify({ note: note || '' }),
    });
    return mapAiProposal(r);
  },

  async extractDocument(file: File): Promise<{ filename: string; fileType: string; characterCount: number; text: string }> {
    const sandbox = getSandboxHandlers();
    if (sandbox) return sandbox.extractDocument(file);
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest('/api/v1/ai/extract-document', {
      method: 'POST',
      body: formData,
    });
  },

  async callMcp(method: string, params: Record<string, unknown> = {}): Promise<McpRpcResponse> {
    const sandbox = getSandboxHandlers();
    if (sandbox) return sandbox.callMcp(method, params);
    const token = getStoredToken();
    const path = '/api/v1/mcp';
    const res = await fetch(buildApiUrl(path), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: `ui-${Date.now()}`,
        method,
        params,
      }),
    });
    const json = (await res.json().catch(() => null)) as McpRpcResponse | null;
    const errMsg = (json as unknown as { message?: string } | null)?.message;
    handleUnauthorizedResponse(res.status, path, errMsg);
    if (!res.ok || !json) {
      throw new Error(errMsg || `MCP call failed (HTTP ${res.status}).`);
    }
    return json;
  },
};

export interface RealtimeChangeEvent {
  type: string;
  module?: string;
  recordCode?: string;
  actor?: string;
  summary?: string;
  reason?: string;
  timestamp?: string;
}

export function subscribeRealtimeEvents(
  onEvent: (event: RealtimeChangeEvent) => void,
  onStatusChange?: (connected: boolean) => void,
): () => void {
  let stopped = false;
  let controller: AbortController | null = null;
  let retryTimer: number | null = null;
  let retryAttempt = 0;

  const connect = async () => {
    const token = getStoredToken();
    if (stopped || !token) return;

    controller = new AbortController();
    let unauthorized = false;
    try {
      const path = '/api/v1/events/stream';
      const res = await fetch(buildApiUrl(path), {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'text/event-stream',
        },
        signal: controller.signal,
      });
      if (res.status === 401) {
        const errJson = (await res.json().catch(() => null)) as { message?: string } | null;
        handleUnauthorizedResponse(res.status, path, errJson?.message);
        unauthorized = true;
        return;
      }
      if (!res.ok || !res.body) {
        throw new Error(`SSE HTTP ${res.status}`);
      }
      retryAttempt = 0;
      onStatusChange?.(true);

      const reader = res.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (!stopped) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split(/\r?\n\r?\n/);
        buffer = chunks.pop() ?? '';
        for (const chunk of chunks) {
          const dataLines = chunk
            .split(/\r?\n/)
            .filter((line) => line.startsWith('data:'))
            .map((line) => line.slice(5).trim());
          if (dataLines.length === 0) continue;
          try {
            const parsed = JSON.parse(dataLines.join('\n')) as RealtimeChangeEvent;
            if (parsed.type === 'SESSION_REVOKED') {
              unauthorized = true;
              triggerSessionRevoked(
                parsed.reason ||
                  'Tài khoản vừa được đăng nhập từ thiết bị khác. Phiên hiện tại đã tự động đăng xuất.',
              );
              return;
            }
            if (parsed.type === 'DATA_CHANGED') {
              onEvent(parsed);
            }
          } catch {
            // ignore non-JSON keepalive lines
          }
        }
      }
    } catch {
      // reconnect below with backoff unless stopped or unauthorized
    } finally {
      onStatusChange?.(false);
      if (!stopped && !unauthorized && getStoredToken()) {
        const baseMs = Math.min(30_000, 2500 * Math.pow(2, retryAttempt));
        retryAttempt = Math.min(retryAttempt + 1, 5);
        const jitter = baseMs * (0.8 + Math.random() * 0.4);
        retryTimer = window.setTimeout(() => void connect(), Math.round(jitter));
      }
    }
  };

  void connect();

  return () => {
    stopped = true;
    if (retryTimer !== null) window.clearTimeout(retryTimer);
    controller?.abort();
    onStatusChange?.(false);
  };
}
