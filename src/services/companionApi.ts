import type {
  ChatMessage,
  CheckInEntry,
  CompanionInsight,
  OpportunityAnalysis,
  RoadmapMilestone,
  StudentProfile,
} from '../types';

export interface RoadmapApiResponse {
  companionWelcome: string;
  strategicFocus: string;
  insights: Array<{ category: string; observation: string }>;
  milestones: Array<Omit<RoadmapMilestone, 'id' | 'status'>>;
}

export interface CheckInApiResponse {
  mentorReply: string;
  nextSmallStep: string;
  newInsight?: { category: string; observation: string };
  suggestedFocusAdjustment?: string;
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const text = await res.text();
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(res.ok ? 'Invalid response from server.' : `Server error (${res.status})`);
  }
  if (!res.ok) {
    const errMsg =
      typeof data === 'object' && data !== null && 'error' in data
        ? String((data as { error: string }).error)
        : `Request failed (${res.status})`;
    throw new Error(errMsg);
  }
  return data as T;
}

export async function generateCompanionRoadmap(params: {
  profile: StudentProfile;
  existingMilestones?: RoadmapMilestone[];
  checkIns?: CheckInEntry[];
  insights?: CompanionInsight[];
  recalibrationNote?: string;
}): Promise<RoadmapApiResponse> {
  const res = await fetch('/api/companion/roadmap', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return parseJsonOrThrow<RoadmapApiResponse>(res);
}

export async function submitCompanionCheckIn(params: {
  profile: StudentProfile;
  milestones: RoadmapMilestone[];
  checkIns: CheckInEntry[];
  insights: CompanionInsight[];
  newCheckIn: CheckInEntry;
}): Promise<CheckInApiResponse> {
  const res = await fetch('/api/companion/checkin', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return parseJsonOrThrow<CheckInApiResponse>(res);
}

export async function analyzeOpportunityGap(params: {
  profile: StudentProfile;
  milestones: RoadmapMilestone[];
  opportunityTitle: string;
  targetText: string;
}): Promise<OpportunityAnalysis> {
  const res = await fetch('/api/companion/analyze-opportunity', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  return parseJsonOrThrow<OpportunityAnalysis>(res);
}

export async function streamCompanionChat(params: {
  profile: StudentProfile;
  milestones: RoadmapMilestone[];
  checkIns: CheckInEntry[];
  insights: CompanionInsight[];
  history: ChatMessage[];
  message: string;
  onChunk: (chunkText: string) => void;
}): Promise<void> {
  const res = await fetch('/api/companion/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      profile: params.profile,
      milestones: params.milestones,
      checkIns: params.checkIns,
      insights: params.insights,
      history: params.history.map((m) => ({ role: m.role, content: m.content })),
      message: params.message,
    }),
  });

  if (!res.ok) {
    await parseJsonOrThrow(res);
  }

  const reader = res.body?.getReader();
  if (!reader) {
    throw new Error('Unable to read streaming mentor response.');
  }

  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith('data:')) continue;
      const jsonStr = trimmed.slice(5).trim();
      if (!jsonStr) continue;
      const parsed = JSON.parse(jsonStr) as { text?: string; done?: boolean; error?: string };
      if (parsed.error) {
        throw new Error(parsed.error);
      }
      if (parsed.text) {
        params.onChunk(parsed.text);
      }
    }
  }
}
