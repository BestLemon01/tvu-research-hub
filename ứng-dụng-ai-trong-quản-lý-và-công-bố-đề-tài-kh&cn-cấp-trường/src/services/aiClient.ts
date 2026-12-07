import { buildApiUrl, getStoredToken, handleUnauthorizedResponse } from './apiClient';
import { getSandboxHandlers } from './sandboxBridge';

export type AITaskType =
  | 'qd402_review'
  | 'journal_triage'
  | 'qd287_hemis'
  | 'exec_dashboard';

export interface AIAnalyzeResponse {
  aiRunId: number;
  markdown: string;
  structuredJson?: Record<string, unknown>;
  taskType: AITaskType;
  promptVersion: string;
  providerMode: string;
  modelDisplayName: string;
  generatedAt: string;
  piiMaskedCount: number;
  piiMaskedByType?: Record<string, number>;
  promptInjectionDetected: boolean;
  injectionFlags?: string[];
  proposalId?: number | null;
  proposalStatus?: string | null;
}

export async function runAIAnalysis(
  taskType: AITaskType,
  inputContent: string,
  options?: { targetId?: string; createProposal?: boolean; signal?: AbortSignal },
): Promise<AIAnalyzeResponse> {
  const sandbox = getSandboxHandlers();
  if (sandbox) {
    return sandbox.runAIAnalysis(taskType, inputContent, options);
  }
  const token = getStoredToken();
  const path = '/api/v1/ai/analyze';
  const res = await fetch(buildApiUrl(path), {
    method: 'POST',
    signal: options?.signal,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      taskType,
      targetId: options?.targetId ? Number(options.targetId) : undefined,
      inputContent,
      createProposal: options?.createProposal ?? true,
    }),
  });

  const payload = await res.json().catch(() => ({}));
  handleUnauthorizedResponse(res.status, path, payload?.message);
  if (!res.ok) {
    throw new Error(payload.message || payload.error || `Yêu cầu AI thất bại (HTTP ${res.status}).`);
  }
  return payload.data as AIAnalyzeResponse;
}

export async function getLatestAIAnalysis(
  taskType: AITaskType,
  targetId?: string,
  signal?: AbortSignal,
): Promise<AIAnalyzeResponse | null> {
  if (getSandboxHandlers()) {
    return null;
  }
  const token = getStoredToken();
  if (!token) {
    return null;
  }
  const params = new URLSearchParams({ taskType });
  if (targetId) {
    params.set('targetId', targetId);
  }
  const path = `/api/v1/ai/runs/latest?${params.toString()}`;
  const res = await fetch(buildApiUrl(path), {
    method: 'GET',
    signal,
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  const payload = await res.json().catch(() => ({}));
  handleUnauthorizedResponse(res.status, path, payload?.message);
  if (!res.ok) {
    return null;
  }
  return (payload.data as AIAnalyzeResponse | null) ?? null;
}
