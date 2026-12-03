import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Circle, Plus, RefreshCw, Sparkles, Trash2 } from 'lucide-react';
import {
  analyzeOpportunityGap,
  generateCompanionRoadmap,
  type RoadmapApiResponse,
} from '../services/companionApi';
import type {
  CheckInEntry,
  CompanionInsight,
  MilestoneStatus,
  OpportunityAnalysis,
  RoadmapMilestone,
  StudentProfile,
} from '../types';

interface RoadmapViewProps {
  profile: StudentProfile;
  milestones: RoadmapMilestone[];
  checkIns: CheckInEntry[];
  insights: CompanionInsight[];
  onUpdateStatus: (id: string, status: MilestoneStatus) => void;
  onReplaceRoadmap: (payload: RoadmapApiResponse) => void;
  onAddMilestones: (items: Array<Omit<RoadmapMilestone, 'id' | 'status'>>) => void;
  onRemoveMilestone: (id: string) => void;
  onAskMentor: (milestone: RoadmapMilestone) => void;
}

type FilterTab = 'all' | 'in_progress' | 'up_next' | 'completed';

export function RoadmapView({
  profile,
  milestones,
  checkIns,
  insights,
  onUpdateStatus,
  onReplaceRoadmap,
  onAddMilestones,
  onRemoveMilestone,
  onAskMentor,
}: RoadmapViewProps) {
  const [filter, setFilter] = useState<FilterTab>('all');
  const [recalibrateNote, setRecalibrateNote] = useState('');
  const [isRecalibrating, setIsRecalibrating] = useState(false);
  const [recalibrateError, setRecalibrateError] = useState<string | null>(null);

  // Custom milestone creator state
  const [showAddMilestone, setShowAddMilestone] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customPhase, setCustomPhase] = useState('Phase 2: Applied Proof');
  const [customDesc, setCustomDesc] = useState('');
  const [customHours, setCustomHours] = useState(6);
  const [customDue, setCustomDue] = useState('Weeks 3-4');
  const [customSkills, setCustomSkills] = useState('');

  // Opportunity / Job Posting Gap Analyzer state
  const [oppTitle, setOppTitle] = useState('');
  const [oppText, setOppText] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [analysisResult, setAnalysisResult] = useState<OpportunityAnalysis | null>(null);
  const [addedToPlan, setAddedToPlan] = useState(false);

  const handleAddCustomMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customTitle.trim()) return;
    const parsedSkills = customSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    onAddMilestones([
      {
        phase: customPhase.trim() || 'Phase 1: Foundations',
        title: customTitle.trim(),
        description: customDesc.trim() || `Complete ${customTitle.trim()} toward ${profile.targetRole}.`,
        whyItMatters: `Directly builds readiness for ${profile.targetRole}.`,
        estimatedHours: Math.max(1, Number(customHours) || 4),
        skills: parsedSkills.length > 0 ? parsedSkills : ['Core Practice'],
        dueLabel: customDue.trim() || 'Flexible',
      },
    ]);
    setCustomTitle('');
    setCustomDesc('');
    setCustomSkills('');
    setShowAddMilestone(false);
  };

  const filteredMilestones = milestones.filter((m) => {
    if (filter === 'all') return true;
    return m.status === filter;
  });

  const handleRecalibrate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recalibrateNote.trim()) return;
    setRecalibrateError(null);
    setIsRecalibrating(true);
    try {
      const updated = await generateCompanionRoadmap({
        profile,
        existingMilestones: milestones,
        checkIns,
        insights,
        recalibrationNote: recalibrateNote.trim(),
      });
      onReplaceRoadmap(updated);
      setRecalibrateNote('');
    } catch (err) {
      setRecalibrateError(err instanceof Error ? err.message : 'Unable to recalibrate roadmap.');
    } finally {
      setIsRecalibrating(false);
    }
  };

  const handleAnalyzeOpportunity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oppText.trim()) return;
    setAnalysisError(null);
    setIsAnalyzing(true);
    setAddedToPlan(false);
    try {
      const result = await analyzeOpportunityGap({
        profile,
        milestones,
        opportunityTitle: oppTitle.trim() || 'Target Opportunity',
        targetText: oppText.trim(),
      });
      setAnalysisResult(result);
    } catch (err) {
      setAnalysisError(err instanceof Error ? err.message : 'Unable to analyze opportunity.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleAddBridgingMilestones = () => {
    if (!analysisResult || analysisResult.bridgingMilestones.length === 0) return;
    onAddMilestones(analysisResult.bridgingMilestones);
    setAddedToPlan(true);
  };

  const statusMeta = (status: MilestoneStatus) => {
    switch (status) {
      case 'completed':
        return { label: 'Completed', color: 'text-emerald-700', Icon: CheckCircle2 };
      case 'in_progress':
        return { label: 'In Progress', color: 'text-blue-700', Icon: Circle };
      case 'skipped':
        return { label: 'Paused', color: 'text-amber-700', Icon: AlertCircle };
      default:
        return { label: 'Up Next', color: 'text-slate-500', Icon: Circle };
    }
  };

  return (
    <div className="space-y-8">
      {/* Header & Filter Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            Adaptive Career Roadmap
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Sequenced milestones toward {profile.targetRole}. Update statuses or recalibrate when your semester shifts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            {[
              { id: 'all' as const, label: `All (${milestones.length})` },
              {
                id: 'in_progress' as const,
                label: `In Progress (${milestones.filter((m) => m.status === 'in_progress').length})`,
              },
              {
                id: 'up_next' as const,
                label: `Up Next (${milestones.filter((m) => m.status === 'up_next').length})`,
              },
              {
                id: 'completed' as const,
                label: `Done (${milestones.filter((m) => m.status === 'completed').length})`,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  filter === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowAddMilestone((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:border-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Milestone</span>
          </button>
        </div>
      </div>

      {showAddMilestone && (
        <form
          onSubmit={handleAddCustomMilestone}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Create Custom Milestone
            </h2>
            <button
              type="button"
              onClick={() => setShowAddMilestone(false)}
              className="text-xs text-slate-500 hover:text-slate-900"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label htmlFor="custom-ms-title" className="block text-xs font-medium text-slate-700 mb-1">
                Milestone Title
              </label>
              <input
                id="custom-ms-title"
                type="text"
                required
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder="e.g., Build and deploy API service with integration tests"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
            <div>
              <label htmlFor="custom-ms-phase" className="block text-xs font-medium text-slate-700 mb-1">
                Phase
              </label>
              <input
                id="custom-ms-phase"
                type="text"
                value={customPhase}
                onChange={(e) => setCustomPhase(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
          </div>
          <div>
            <label htmlFor="custom-ms-desc" className="block text-xs font-medium text-slate-700 mb-1">
              Concrete Deliverable
            </label>
            <input
              id="custom-ms-desc"
              type="text"
              value={customDesc}
              onChange={(e) => setCustomDesc(e.target.value)}
              placeholder="What will you build, publish, or practice?"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="custom-ms-hours" className="block text-xs font-medium text-slate-700 mb-1">
                Estimated Hours
              </label>
              <input
                id="custom-ms-hours"
                type="number"
                min={1}
                max={60}
                value={customHours}
                onChange={(e) => setCustomHours(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
            <div>
              <label htmlFor="custom-ms-due" className="block text-xs font-medium text-slate-700 mb-1">
                Timeframe
              </label>
              <input
                id="custom-ms-due"
                type="text"
                value={customDue}
                onChange={(e) => setCustomDue(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
            <div>
              <label htmlFor="custom-ms-skills" className="block text-xs font-medium text-slate-700 mb-1">
                Skills (comma-separated)
              </label>
              <input
                id="custom-ms-skills"
                type="text"
                value={customSkills}
                onChange={(e) => setCustomSkills(e.target.value)}
                placeholder="e.g., FastAPI, Testing"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
            >
              Add to Roadmap
            </button>
          </div>
        </form>
      )}

      {/* Recalibrate Plan Bar */}
      <form
        onSubmit={handleRecalibrate}
        className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
      >
        <input
          type="text"
          value={recalibrateNote}
          onChange={(e) => setRecalibrateNote(e.target.value)}
          placeholder="Life shifted? e.g., 'Finals start in 2 weeks, lighten my load' or 'I got an interview for a backend role'"
          className="flex-1 px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:bg-white"
        />
        <button
          type="submit"
          disabled={isRecalibrating || !recalibrateNote.trim()}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${isRecalibrating ? 'animate-spin' : ''}`} />
          <span>{isRecalibrating ? 'Recalibrating...' : 'Recalibrate Plan'}</span>
        </button>
      </form>
      {recalibrateError && (
        <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
          {recalibrateError}
        </div>
      )}

      {/* Main Split: Milestone Sequence (7 cols) + Opportunity Gap Analyzer (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
          {filteredMilestones.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No milestones match this filter right now.
            </div>
          ) : (
            filteredMilestones.map((m) => {
              const meta = statusMeta(m.status);
              const StatusIcon = meta.Icon;
              return (
                <div key={m.id} className="p-6 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className={`inline-flex items-center gap-1 font-medium ${meta.color}`}>
                        <StatusIcon className="w-3.5 h-3.5" />
                        <span>{meta.label}</span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{m.phase}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{m.estimatedHours} hrs</span>
                      <span aria-hidden="true">·</span>
                      <span>{m.dueLabel}</span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        aria-label={`Status for ${m.title}`}
                        value={m.status}
                        onChange={(e) => onUpdateStatus(m.id, e.target.value as MilestoneStatus)}
                        className="px-2.5 py-1 text-xs font-medium bg-slate-50 border border-slate-200 rounded-md text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-700"
                      >
                        <option value="up_next">Up Next</option>
                        <option value="in_progress">In Progress</option>
                        <option value="completed">Completed</option>
                        <option value="skipped">Paused</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => onRemoveMilestone(m.id)}
                        aria-label={`Remove ${m.title}`}
                        className="p-1 text-slate-400 hover:text-red-600 rounded"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div>
                    <h3
                      className={`text-base font-semibold ${
                        m.status === 'completed' ? 'text-slate-500 line-through' : 'text-slate-900'
                      }`}
                    >
                      {m.title}
                    </h3>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">{m.description}</p>
                    <p className="text-xs text-slate-500 mt-1.5">
                      Goal link: {m.whyItMatters}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <div className="text-xs text-slate-500">{m.skills.join(' · ')}</div>
                    <button
                      type="button"
                      onClick={() => onAskMentor(m)}
                      className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
                    >
                      Coach me on this step
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </section>

        {/* Right Column: Opportunity / Job Description Gap Analyzer */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Target Opportunity Gap Check
            </h2>
            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
              Paste a real internship listing, job description, or course syllabus. Wayfinder compares it against your profile and suggests exact bridging milestones.
            </p>
          </div>

          <form onSubmit={handleAnalyzeOpportunity} className="space-y-3">
            <div>
              <label htmlFor="opp-title" className="block text-xs font-medium text-slate-700 mb-1">
                Opportunity or Role Title
              </label>
              <input
                id="opp-title"
                type="text"
                value={oppTitle}
                onChange={(e) => setOppTitle(e.target.value)}
                placeholder="e.g., Summer 2027 ML Intern at GridSense"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label htmlFor="opp-text" className="block text-xs font-medium text-slate-700 mb-1">
                Paste Requirements or Syllabus
              </label>
              <textarea
                id="opp-text"
                rows={5}
                value={oppText}
                onChange={(e) => setOppText(e.target.value)}
                placeholder="Paste bullet points from a job description or project requirements..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <button
              type="submit"
              disabled={isAnalyzing || oppText.trim().length < 20}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors"
            >
              <Sparkles className="w-4 h-4" />
              <span>{isAnalyzing ? 'Analyzing Fit & Gaps...' : 'Analyze Fit & Gaps'}</span>
            </button>
          </form>

          {analysisError && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {analysisError}
            </div>
          )}

          {analysisResult && (
            <div className="pt-4 border-t border-slate-200 space-y-4">
              <div>
                <div className="text-xs font-medium text-blue-700">{analysisResult.readinessLabel}</div>
                <p className="text-sm text-slate-700 mt-1 leading-relaxed">
                  {analysisResult.alignmentSummary}
                </p>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-900">Your Matched Strengths</div>
                <ul className="space-y-1 text-xs text-slate-600 list-disc list-inside">
                  {analysisResult.matchedStrengths.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ul>
              </div>

              <div className="space-y-1.5">
                <div className="text-xs font-semibold text-slate-900">Critical Gaps to Close</div>
                <ul className="space-y-1 text-xs text-slate-600 list-disc list-inside">
                  {analysisResult.criticalGaps.map((g) => (
                    <li key={g}>{g}</li>
                  ))}
                </ul>
              </div>

              {analysisResult.bridgingMilestones.length > 0 && (
                <div className="pt-2 space-y-2.5">
                  <div className="text-xs font-semibold text-slate-900">
                    Recommended Bridging Milestones ({analysisResult.bridgingMilestones.length})
                  </div>
                  <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                    {analysisResult.bridgingMilestones.map((bm, i) => (
                      <div key={i} className="p-3 space-y-1">
                        <div className="text-xs font-semibold text-slate-900">{bm.title}</div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          {bm.estimatedHours} hrs · {bm.dueLabel}
                        </div>
                        <p className="text-xs text-slate-600">{bm.description}</p>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={addedToPlan}
                    onClick={handleAddBridgingMilestones}
                    className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-emerald-700 rounded-lg transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{addedToPlan ? 'Added to Roadmap' : 'Add Bridging Milestones to Roadmap'}</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
