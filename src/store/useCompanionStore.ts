import { useCallback, useEffect, useState } from 'react';
import type {
  ChatMessage,
  CheckInEntry,
  CompanionInsight,
  CompanionState,
  MilestoneStatus,
  RoadmapMilestone,
  StudentProfile,
} from '../types';

const LEGACY_STORAGE_KEY = 'wayfinder_student_companion_v1';
const STORAGE_KEY = 'wayfinder_companions_v2';

export const EMPTY_PROFILE: StudentProfile = {
  name: '',
  academicStage: 'Undergraduate Junior',
  major: '',
  institution: '',
  targetRole: '',
  targetHorizon: '6 months',
  weeklyHours: 8,
  currentSkills: [],
  learningStyle: 'Learning by building small end-to-end projects',
  biggestChallenge: 'Balancing coursework deadlines with consistent career prep',
  motivation: '',
};

export function createEmptyCompanionState(id?: string): CompanionState {
  return {
    id: id ?? `comp_${Date.now()}`,
    isOnboarded: false,
    profile: EMPTY_PROFILE,
    companionWelcome: '',
    strategicFocus: '',
    insights: [],
    milestones: [],
    checkIns: [],
    messages: [],
    lastUpdated: new Date().toISOString(),
  };
}

export const INITIAL_STATE: CompanionState = createEmptyCompanionState('comp_default');

export const STUDENT_PRESETS: Array<{ label: string; subtitle: string; profile: StudentProfile }> = [
  {
    label: 'Maya Chen',
    subtitle: 'Junior CS · Aspiring ML Systems Engineer',
    profile: {
      name: 'Maya Chen',
      academicStage: 'Undergraduate Junior',
      major: 'Computer Science & Environmental Studies',
      institution: 'State University',
      targetRole: 'Machine Learning Systems Engineer (Climate Tech)',
      targetHorizon: '9 months (Fall Internship / New Grad)',
      weeklyHours: 9,
      currentSkills: [
        { name: 'Python', level: 'Proficient' },
        { name: 'PyTorch', level: 'Developing' },
        { name: 'SQL & Data Pipelines', level: 'Developing' },
        { name: 'Docker & FastAPI', level: 'Exploring' },
      ],
      learningStyle: 'Hands-on prototyping with tight feedback loops and real datasets',
      biggestChallenge: 'Moving beyond notebook experiments into reproducible production systems',
      motivation: 'Wants to build forecasting tools that directly reduce grid energy waste',
    },
  },
  {
    label: 'Jordan Patel',
    subtitle: 'Senior Design · Aspiring Product Designer',
    profile: {
      name: 'Jordan Patel',
      academicStage: 'Final-Year Undergraduate',
      major: 'Human-Computer Interaction',
      institution: 'Design Institute',
      targetRole: 'Associate Product Designer (B2B Workflow Tools)',
      targetHorizon: '5 months (Before Graduation)',
      weeklyHours: 10,
      currentSkills: [
        { name: 'Figma Prototyping', level: 'Proficient' },
        { name: 'User Interviews', level: 'Developing' },
        { name: 'Design Systems', level: 'Developing' },
        { name: 'HTML / CSS / React Basics', level: 'Exploring' },
      ],
      learningStyle: 'Critiquing real products and translating messy workflows into clean UI',
      biggestChallenge: 'Explaining business trade-offs and measurable outcomes in case studies',
      motivation: 'Turning complex technical software into calm, approachable tools for everyday users',
    },
  },
];

interface MultiCompanionStoreData {
  activeId: string;
  companions: CompanionState[];
}

function loadSavedStore(): MultiCompanionStoreData {
  try {
    const rawV2 = localStorage.getItem(STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as MultiCompanionStoreData;
      if (parsed && Array.isArray(parsed.companions) && parsed.companions.length > 0) {
        const activeExists = parsed.companions.some((c) => c.id === parsed.activeId);
        return {
          activeId: activeExists ? parsed.activeId : parsed.companions[0].id,
          companions: parsed.companions,
        };
      }
    }

    // Migrate v1 single-companion state if present
    const rawLegacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (rawLegacy) {
      const legacy = JSON.parse(rawLegacy) as Omit<CompanionState, 'id'> & { id?: string };
      if (legacy && typeof legacy === 'object' && legacy.profile && legacy.isOnboarded) {
        const migrated: CompanionState = {
          ...legacy,
          id: legacy.id || 'comp_migrated_1',
        };
        return { activeId: migrated.id, companions: [migrated] };
      }
    }
  } catch {
    // Fallback to empty store
  }
  return { activeId: '', companions: [] };
}

export function useCompanionStore() {
  const [store, setStore] = useState<MultiCompanionStoreData>(loadSavedStore);
  const [isCreatingNew, setIsCreatingNew] = useState<boolean>(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch {
      // Ignore storage quota issues silently
    }
  }, [store]);

  const activeCompanion: CompanionState =
    store.companions.find((c) => c.id === store.activeId) ??
    store.companions[0] ??
    INITIAL_STATE;

  const updateActiveCompanion = useCallback(
    (updater: (prev: CompanionState) => CompanionState) => {
      setStore((prev) => {
        const targetId =
          prev.companions.some((c) => c.id === prev.activeId)
            ? prev.activeId
            : prev.companions[0]?.id;
        if (!targetId) return prev;
        return {
          ...prev,
          companions: prev.companions.map((c) => (c.id === targetId ? updater(c) : c)),
        };
      });
    },
    []
  );

  const completeOnboarding = useCallback(
    (payload: {
      profile: StudentProfile;
      companionWelcome: string;
      strategicFocus: string;
      insights: Array<{ category: string; observation: string }>;
      milestones: Array<Omit<RoadmapMilestone, 'id' | 'status'>>;
    }) => {
      const now = new Date().toISOString();
      const newId = `comp_${Date.now()}`;
      const mappedMilestones: RoadmapMilestone[] = payload.milestones.map((m, idx) => ({
        ...m,
        id: `ms_${Date.now()}_${idx}`,
        status: idx === 0 ? 'in_progress' : 'up_next',
      }));

      const mappedInsights: CompanionInsight[] = payload.insights.map((ins, idx) => ({
        id: `ins_${Date.now()}_${idx}`,
        category: ins.category,
        observation: ins.observation,
        createdAt: now,
      }));

      const initialMessage: ChatMessage = {
        id: `msg_${Date.now()}`,
        role: 'assistant',
        content: `${payload.companionWelcome}\n\nRight now, your highest-leverage focus is: ${payload.strategicFocus} Ask me anytime to break down your first milestone, prep for an interview, or re-balance your week when classes get heavy.`,
        timestamp: now,
      };

      const created: CompanionState = {
        id: newId,
        isOnboarded: true,
        profile: payload.profile,
        companionWelcome: payload.companionWelcome,
        strategicFocus: payload.strategicFocus,
        insights: mappedInsights,
        milestones: mappedMilestones,
        checkIns: [],
        messages: [initialMessage],
        lastUpdated: now,
      };

      setStore((prev) => ({
        activeId: newId,
        companions: [...prev.companions, created],
      }));
      setIsCreatingNew(false);
    },
    []
  );

  const startCreateNew = useCallback(() => {
    setIsCreatingNew(true);
  }, []);

  const cancelCreateNew = useCallback(() => {
    setIsCreatingNew(false);
  }, []);

  const switchCompanion = useCallback((id: string) => {
    setStore((prev) => {
      if (!prev.companions.some((c) => c.id === id)) return prev;
      return { ...prev, activeId: id };
    });
    setIsCreatingNew(false);
  }, []);

  const deleteCompanion = useCallback((id: string) => {
    setStore((prev) => {
      const remaining = prev.companions.filter((c) => c.id !== id);
      if (remaining.length === 0) {
        return { activeId: '', companions: [] };
      }
      const nextActive = prev.activeId === id ? remaining[0].id : prev.activeId;
      return { activeId: nextActive, companions: remaining };
    });
  }, []);

  const updateProfile = useCallback(
    (profile: StudentProfile) => {
      updateActiveCompanion((prev) => ({
        ...prev,
        profile,
        lastUpdated: new Date().toISOString(),
      }));
    },
    [updateActiveCompanion]
  );

  const replaceRoadmap = useCallback(
    (payload: {
      companionWelcome: string;
      strategicFocus: string;
      insights: Array<{ category: string; observation: string }>;
      milestones: Array<Omit<RoadmapMilestone, 'id' | 'status'>>;
    }) => {
      const now = new Date().toISOString();
      updateActiveCompanion((prev) => {
        const completed = prev.milestones.filter((m) => m.status === 'completed');
        const nextMilestones: RoadmapMilestone[] = payload.milestones.map((m, idx) => ({
          ...m,
          id: `ms_${Date.now()}_${idx}`,
          status: idx === 0 ? 'in_progress' : 'up_next',
        }));

        const mergedInsights: CompanionInsight[] = payload.insights.map((ins, idx) => ({
          id: `ins_${Date.now()}_${idx}`,
          category: ins.category,
          observation: ins.observation,
          createdAt: now,
        }));

        return {
          ...prev,
          companionWelcome: payload.companionWelcome,
          strategicFocus: payload.strategicFocus,
          insights: mergedInsights.length > 0 ? mergedInsights : prev.insights,
          milestones: [...completed, ...nextMilestones],
          lastUpdated: now,
        };
      });
    },
    [updateActiveCompanion]
  );

  const updateMilestoneStatus = useCallback(
    (id: string, status: MilestoneStatus) => {
      updateActiveCompanion((prev) => ({
        ...prev,
        milestones: prev.milestones.map((m) => (m.id === id ? { ...m, status } : m)),
        lastUpdated: new Date().toISOString(),
      }));
    },
    [updateActiveCompanion]
  );

  const addMilestones = useCallback(
    (items: Array<Omit<RoadmapMilestone, 'id' | 'status'>>) => {
      const now = Date.now();
      updateActiveCompanion((prev) => ({
        ...prev,
        milestones: [
          ...prev.milestones,
          ...items.map((item, idx) => ({
            ...item,
            id: `ms_custom_${now}_${idx}`,
            status: 'up_next' as MilestoneStatus,
          })),
        ],
        lastUpdated: new Date().toISOString(),
      }));
    },
    [updateActiveCompanion]
  );

  const removeMilestone = useCallback(
    (id: string) => {
      updateActiveCompanion((prev) => ({
        ...prev,
        milestones: prev.milestones.filter((m) => m.id !== id),
        lastUpdated: new Date().toISOString(),
      }));
    },
    [updateActiveCompanion]
  );

  const addCheckIn = useCallback(
    (
      entry: CheckInEntry,
      newInsight?: { category: string; observation: string },
      suggestedFocus?: string
    ) => {
      const now = new Date().toISOString();
      updateActiveCompanion((prev) => {
        const updatedInsights =
          newInsight && newInsight.observation.trim()
            ? [
                {
                  id: `ins_${Date.now()}`,
                  category: newInsight.category || 'Learning Pattern',
                  observation: newInsight.observation.trim(),
                  createdAt: now,
                },
                ...prev.insights,
              ].slice(0, 12)
            : prev.insights;

        return {
          ...prev,
          checkIns: [entry, ...prev.checkIns],
          insights: updatedInsights,
          strategicFocus:
            suggestedFocus && suggestedFocus.trim().length > 4
              ? suggestedFocus.trim()
              : prev.strategicFocus,
          lastUpdated: now,
        };
      });
    },
    [updateActiveCompanion]
  );

  const addInsight = useCallback(
    (category: string, observation: string) => {
      if (!observation.trim()) return;
      const now = new Date().toISOString();
      updateActiveCompanion((prev) => ({
        ...prev,
        insights: [
          {
            id: `ins_${Date.now()}`,
            category,
            observation: observation.trim(),
            createdAt: now,
          },
          ...prev.insights,
        ],
        lastUpdated: now,
      }));
    },
    [updateActiveCompanion]
  );

  const removeInsight = useCallback(
    (id: string) => {
      updateActiveCompanion((prev) => ({
        ...prev,
        insights: prev.insights.filter((i) => i.id !== id),
        lastUpdated: new Date().toISOString(),
      }));
    },
    [updateActiveCompanion]
  );

  const setMessages = useCallback(
    (updater: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => {
      updateActiveCompanion((prev) => ({
        ...prev,
        messages: typeof updater === 'function' ? updater(prev.messages) : updater,
        lastUpdated: new Date().toISOString(),
      }));
    },
    [updateActiveCompanion]
  );

  const resetCompanion = useCallback(() => {
    localStorage.removeItem(LEGACY_STORAGE_KEY);
    localStorage.removeItem(STORAGE_KEY);
    setStore({ activeId: '', companions: [] });
    setIsCreatingNew(false);
  }, []);

  return {
    state: activeCompanion,
    companions: store.companions,
    isCreatingNew,
    startCreateNew,
    cancelCreateNew,
    switchCompanion,
    deleteCompanion,
    completeOnboarding,
    updateProfile,
    replaceRoadmap,
    updateMilestoneStatus,
    addMilestones,
    removeMilestone,
    addCheckIn,
    addInsight,
    removeInsight,
    setMessages,
    resetCompanion,
  };
}
