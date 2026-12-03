import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Circle, Clock, Compass, MessageSquare, Plus } from 'lucide-react';
import type { CheckInEntry, CompanionInsight, CompanionState, MilestoneStatus, RoadmapMilestone, StudentProfile } from '../types';

interface OverviewViewProps {
  activeCompanionId: string;
  companions: CompanionState[];
  profile: StudentProfile;
  companionWelcome: string;
  strategicFocus: string;
  insights: CompanionInsight[];
  milestones: RoadmapMilestone[];
  checkIns: CheckInEntry[];
  onSwitchCompanion: (id: string) => void;
  onCreateAnother: () => void;
  onOpenCheckIn: () => void;
  onNavigate: (tab: 'overview' | 'roadmap' | 'mentor' | 'profile') => void;
  onAskMentorAboutMilestone: (milestone: RoadmapMilestone) => void;
  onUpdateMilestoneStatus: (id: string, status: MilestoneStatus) => void;
  onAddInsight: (category: string, observation: string) => void;
  onRemoveInsight: (id: string) => void;
}

export function OverviewView({
  activeCompanionId,
  companions,
  profile,
  companionWelcome,
  strategicFocus,
  insights,
  milestones,
  checkIns,
  onSwitchCompanion,
  onCreateAnother,
  onOpenCheckIn,
  onNavigate,
  onAskMentorAboutMilestone,
  onUpdateMilestoneStatus,
  onAddInsight,
  onRemoveInsight,
}: OverviewViewProps) {
  const [emblemFailed, setEmblemFailed] = useState(false);
  const [newInsightText, setNewInsightText] = useState('');
  const [newInsightCat, setNewInsightCat] = useState('Learning Pattern');
  const [showAddInsight, setShowAddInsight] = useState(false);

  const completedCount = milestones.filter((m) => m.status === 'completed').length;
  const totalCount = milestones.length;
  const totalHoursLogged = checkIns.reduce((sum, c) => sum + (c.hoursLogged || 0), 0);
  const activeMilestones = milestones.filter((m) => m.status === 'in_progress');
  const upcomingMilestones = milestones.filter((m) => m.status === 'up_next').slice(0, 2);
  const focusQueue = [...activeMilestones, ...upcomingMilestones].slice(0, 3);

  const handleSaveInsight = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newInsightText.trim()) return;
    onAddInsight(newInsightCat, newInsightText);
    setNewInsightText('');
    setShowAddInsight(false);
  };

  return (
    <div className="space-y-8">
      {/* Saved Companion Plans Switcher */}
      <section className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 rounded-lg">
          {companions.map((comp) => {
            const isCurrent = comp.id === activeCompanionId;
            return (
              <button
                key={comp.id}
                type="button"
                onClick={() => onSwitchCompanion(comp.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  isCurrent
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {comp.profile.name} · {comp.profile.targetRole}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onCreateAnother}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-blue-700 bg-white border border-slate-200 hover:border-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Create Another Plan</span>
        </button>
      </section>

      {/* Top Companion Briefing Banner */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-5">
            <div className="w-14 h-14 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden shrink-0">
              {!emblemFailed ? (
                <img
                  src="/src/assets/images/wayfinder_compass_emblem_1796282390858.jpg"
                  alt="Wayfinder compass emblem"
                  referrerPolicy="no-referrer"
                  onError={() => setEmblemFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-blue-700">
                  <Compass className="w-6 h-6" />
                </div>
              )}
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>{profile.name}</span>
                <span aria-hidden="true">·</span>
                <span>{profile.academicStage}</span>
                <span aria-hidden="true">·</span>
                <span>Goal: {profile.targetRole}</span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
                {strategicFocus || `Guiding your path toward ${profile.targetRole}`}
              </h1>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-3xl">
                {companionWelcome}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('mentor')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <MessageSquare className="w-4 h-4 text-slate-500" />
              <span>Ask Mentor</span>
            </button>
            <button
              type="button"
              onClick={onOpenCheckIn}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>Log Check-In</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>

      {/* 4-Column Tabular Metrics Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 border border-slate-200 bg-white rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Roadmap Progress</div>
          <div className="mt-1.5 text-2xl font-display font-bold text-slate-900 font-mono tabular-nums">
            {completedCount} / {totalCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">Milestones completed</div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Weekly Capacity</div>
          <div className="mt-1.5 text-2xl font-display font-bold text-slate-900 font-mono tabular-nums">
            {profile.weeklyHours} hrs
          </div>
          <div className="mt-1 text-xs text-slate-500">Committed per week</div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Invested Momentum</div>
          <div className="mt-1.5 text-2xl font-display font-bold text-slate-900 font-mono tabular-nums">
            {totalHoursLogged.toFixed(1)} hrs
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Across {checkIns.length} check-{checkIns.length === 1 ? 'in' : 'ins'}
          </div>
        </div>

        <div className="p-5">
          <div className="text-xs font-medium text-slate-500">Target Horizon</div>
          <div className="mt-1.5 text-lg font-display font-bold text-slate-900 truncate">
            {profile.targetHorizon}
          </div>
          <div className="mt-1 text-xs text-slate-500 truncate">{profile.major}</div>
        </div>
      </section>

      {/* Main 2-Column Workspace Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column (7 cols): Guided Active Queue */}
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-xl">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Current Focus Queue
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Next actionable steps sequenced for your {profile.weeklyHours}h/week schedule
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('roadmap')}
              className="text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
            >
              Full Roadmap
            </button>
          </div>

          {focusQueue.length === 0 ? (
            <div className="p-8 text-center space-y-3">
              <p className="text-sm font-medium text-slate-800">
                Every milestone in your current queue is completed.
              </p>
              <p className="text-xs text-slate-500">
                Open your roadmap to recalibrate your next phase or analyze a new job listing.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('roadmap')}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
              >
                Open Roadmap
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {focusQueue.map((milestone) => {
                const isActive = milestone.status === 'in_progress';
                return (
                  <div key={milestone.id} className="p-6 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <span className={isActive ? 'font-semibold text-blue-700' : 'text-slate-600'}>
                          {isActive ? 'In Progress' : 'Up Next'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{milestone.phase}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{milestone.estimatedHours} hrs</span>
                        <span aria-hidden="true">·</span>
                        <span>{milestone.dueLabel}</span>
                      </div>
                    </div>

                    <div>
                      <h3 className="text-base font-semibold text-slate-900">{milestone.title}</h3>
                      <p className="text-sm text-slate-600 mt-1 leading-relaxed">{milestone.description}</p>
                      <p className="text-xs text-slate-500 mt-2">
                        Why this matters: {milestone.whyItMatters}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                      <div className="text-xs text-slate-500">
                        {milestone.skills.join(' · ')}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onAskMentorAboutMilestone(milestone)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                        >
                          Break Down Step
                        </button>
                        {!isActive ? (
                          <button
                            type="button"
                            onClick={() => onUpdateMilestoneStatus(milestone.id, 'in_progress')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors whitespace-nowrap shrink-0"
                          >
                            <Circle className="w-3.5 h-3.5" />
                            <span>Start</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onUpdateMilestoneStatus(milestone.id, 'completed')}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors whitespace-nowrap shrink-0"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Mark Done</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Column (5 cols): Companion Understanding + Recent Check-Ins */}
        <div className="lg:col-span-5 space-y-8">
          <section className="bg-white border border-slate-200 rounded-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-900">
                  What Wayfinder Understands
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Living memory shaped by your profile and check-ins
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddInsight((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Note</span>
              </button>
            </div>

            {showAddInsight && (
              <form onSubmit={handleSaveInsight} className="p-5 border-b border-slate-200 bg-slate-50 space-y-3">
                <div className="flex gap-2">
                  <select
                    aria-label="Insight category"
                    value={newInsightCat}
                    onChange={(e) => setNewInsightCat(e.target.value)}
                    className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
                  >
                    <option value="Learning Pattern">Learning Pattern</option>
                    <option value="Core Edge">Core Edge</option>
                    <option value="Risk Watchout">Risk Watchout</option>
                    <option value="Motivation">Motivation</option>
                  </select>
                  <input
                    type="text"
                    value={newInsightText}
                    onChange={(e) => setNewInsightText(e.target.value)}
                    placeholder="e.g., I retain concepts better when I write a short blog note"
                    className="flex-1 px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddInsight(false)}
                    className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-3 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md"
                  >
                    Save Memory
                  </button>
                </div>
              </form>
            )}

            <div className="divide-y divide-slate-200">
              {insights.length === 0 ? (
                <div className="p-6 text-sm text-slate-500">
                  Log your first check-in or chat with your mentor so Wayfinder can build observations about your working rhythm.
                </div>
              ) : (
                insights.slice(0, 5).map((item) => (
                  <div key={item.id} className="px-6 py-4 flex items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="text-xs font-medium text-slate-500">{item.category}</div>
                      <p className="text-sm text-slate-800 leading-relaxed">{item.observation}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveInsight(item.id)}
                      aria-label="Remove observation"
                      className="text-xs text-slate-400 hover:text-slate-700 shrink-0"
                    >
                      Dismiss
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Recent Check-Ins
              </h2>
              <button
                type="button"
                onClick={onOpenCheckIn}
                className="text-xs font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap shrink-0"
              >
                New Entry
              </button>
            </div>

            {checkIns.length === 0 ? (
              <div className="p-6 space-y-3">
                <p className="text-sm text-slate-600">
                  No check-ins logged yet. Share a quick 1-minute progress note so Wayfinder can track your energy and coach you around midterms or blockers.
                </p>
                <button
                  type="button"
                  onClick={onOpenCheckIn}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span>Log First Check-In</span>
                </button>
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {checkIns.slice(0, 3).map((entry) => (
                  <div key={entry.id} className="p-5 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-slate-500 font-mono tabular-nums">
                      <span>{entry.date}</span>
                      <span aria-hidden="true">·</span>
                      <span>Energy: {entry.energy}</span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.hoursLogged}h</span>
                    </div>
                    <p className="text-sm text-slate-900">{entry.summary}</p>
                    {entry.mentorReply && (
                      <div className="pt-2 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
                        <span className="font-semibold text-slate-800">Wayfinder: </span>
                        {entry.mentorReply}
                      </div>
                    )}
                    {entry.nextSmallStep && (
                      <div className="text-xs text-blue-700 font-medium">
                        Next 30-min step: {entry.nextSmallStep}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
