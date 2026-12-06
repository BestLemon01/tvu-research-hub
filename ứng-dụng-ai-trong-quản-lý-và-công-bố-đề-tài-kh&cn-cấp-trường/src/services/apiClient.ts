import type {
  ActiveNavSection,
  AiProposalRecord,
  AiRunRecord,
  CrossrefVerificationResult,
  DashboardSummary,
  HealthStatus,
  HumanDecisionLog,
  JournalManuscript,
  JournalStepIndex,
  McpRpcResponse,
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

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: () => void) {
  unauthorizedHandler = handler;
}

export function handleUnauthorizedResponse(status: number, path?: string): boolean {
  if (status === 401 && path !== '/api/v1/auth/login') {
    setStoredToken(null);
    unauthorizedHandler?.();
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

  handleUnauthorizedResponse(res.status, path);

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
    payload: { title?: string; field?: string; budgetMillions?: number; rawDossierText?: string },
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

  async advanceProjectStage(projectId: string, note: string): Promise<ResearchProject> {
    const raw = await apiRequest<Record<string, unknown>>(
      `/api/v1/research-projects/${projectId}/advance-stage`,
      {
        method: 'POST',
        body: JSON.stringify({ note }),
      },
    );
    return mapProject(raw);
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
    payload: { titleVi?: string; titleEn?: string; rawManuscriptText?: string },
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

  async approveOutput(outputId: string): Promise<ResearchOutputRecord> {
    const raw = await apiRequest<Record<string, unknown>>(
      `/api/v1/research-outputs/${outputId}/approve`,
      { method: 'POST' },
    );
    return mapOutput(raw);
  },

  async downloadHemisCsv(sheet: 'NV' | 'BBKH'): Promise<void> {
    const sandbox = getSandboxHandlers();
    if (sandbox) return sandbox.downloadHemisCsv(sheet);
    const token = getStoredToken();
    const path = `/api/v1/research-outputs/export-csv?sheet=${sheet}`;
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
    link.download = `HEMIS_TVU_Sheet_${sheet}_${new Date().getFullYear()}.csv`;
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
    return rows.map((r) => ({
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
    }));
  },

  async confirmProposal(proposalId: string, note?: string): Promise<AiProposalRecord> {
    const r = await apiRequest<Record<string, unknown>>(`/api/v1/ai-proposals/${proposalId}/confirm`, {
      method: 'POST',
      body: JSON.stringify({ note: note || '' }),
    });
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
  },

  async rejectProposal(proposalId: string, note?: string): Promise<AiProposalRecord> {
    const r = await apiRequest<Record<string, unknown>>(`/api/v1/ai-proposals/${proposalId}/reject`, {
      method: 'POST',
      body: JSON.stringify({ note: note || '' }),
    });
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
    handleUnauthorizedResponse(res.status, path);
    const json = (await res.json().catch(() => null)) as McpRpcResponse | null;
    if (!res.ok || !json) {
      const msg = (json as unknown as { message?: string } | null)?.message;
      throw new Error(msg || `MCP call failed (HTTP ${res.status}).`);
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
      if (handleUnauthorizedResponse(res.status, path)) {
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
