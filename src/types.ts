export type SkillLevel = 'Exploring' | 'Developing' | 'Proficient';

export interface SkillItem {
  name: string;
  level: SkillLevel;
}

export interface StudentProfile {
  name: string;
  academicStage: string;
  major: string;
  institution: string;
  targetRole: string;
  targetHorizon: string;
  weeklyHours: number;
  currentSkills: SkillItem[];
  learningStyle: string;
  biggestChallenge: string;
  motivation: string;
}

export type InsightCategory =
  | 'Learning Pattern'
  | 'Core Edge'
  | 'Risk Watchout'
  | 'Motivation';

export interface CompanionInsight {
  id: string;
  category: InsightCategory | string;
  observation: string;
  createdAt: string;
}

export type MilestoneStatus = 'up_next' | 'in_progress' | 'completed' | 'skipped';

export interface RoadmapMilestone {
  id: string;
  phase: string;
  title: string;
  description: string;
  whyItMatters: string;
  estimatedHours: number;
  skills: string[];
  status: MilestoneStatus;
  dueLabel: string;
}

export type EnergyLevel = 'Low' | 'Steady' | 'High';

export interface CheckInEntry {
  id: string;
  date: string;
  energy: EnergyLevel;
  hoursLogged: number;
  summary: string;
  blocker?: string;
  mentorReply?: string;
  nextSmallStep?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface OpportunityAnalysis {
  opportunityTitle: string;
  readinessLabel: string;
  alignmentSummary: string;
  matchedStrengths: string[];
  criticalGaps: string[];
  bridgingMilestones: Array<{
    phase: string;
    title: string;
    description: string;
    whyItMatters: string;
    estimatedHours: number;
    skills: string[];
    dueLabel: string;
  }>;
}

export interface CompanionState {
  id: string;
  isOnboarded: boolean;
  profile: StudentProfile;
  companionWelcome: string;
  strategicFocus: string;
  insights: CompanionInsight[];
  milestones: RoadmapMilestone[];
  checkIns: CheckInEntry[];
  messages: ChatMessage[];
  lastUpdated: string;
}
