import React, { useEffect, useState } from 'react';
import { Download, Plus, RotateCcw, Save, Trash2, X } from 'lucide-react';
import type { CompanionState, SkillLevel, StudentProfile } from '../types';

interface ProfileViewProps {
  state: CompanionState;
  companions: CompanionState[];
  onSwitchCompanion: (id: string) => void;
  onCreateAnother: () => void;
  onDeleteCompanion: (id: string) => void;
  onUpdateProfile: (profile: StudentProfile) => void;
  onResetAll: () => void;
}

const SKILL_LEVELS: SkillLevel[] = ['Exploring', 'Developing', 'Proficient'];

export function ProfileView({
  state,
  companions,
  onSwitchCompanion,
  onCreateAnother,
  onDeleteCompanion,
  onUpdateProfile,
  onResetAll,
}: ProfileViewProps) {
  const [draft, setDraft] = useState<StudentProfile>(state.profile);
  const [skillName, setSkillName] = useState('');
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('Developing');
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setDraft(state.profile);
  }, [state.id, state.profile]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateProfile(draft);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleAddSkill = () => {
    const trimmed = skillName.trim();
    if (!trimmed) return;
    if (draft.currentSkills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      setSkillName('');
      return;
    }
    setDraft((prev) => ({
      ...prev,
      currentSkills: [...prev.currentSkills, { name: trimmed, level: skillLevel }],
    }));
    setSkillName('');
  };

  const handleExportDossier = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wayfinder-${draft.name.toLowerCase().replace(/\s+/g, '-') || 'student'}-plan.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Student Profile & Preferences
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Keep your academic timeline, skills, and weekly bandwidth up to date as semesters change.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={onCreateAnother}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Another Plan</span>
          </button>
          <button
            type="button"
            onClick={handleExportDossier}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* Saved Companion Plans */}
      <section className="bg-white border border-slate-200 rounded-xl">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900">
              Saved Companion Plans ({companions.length})
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Switch between student profiles or explore multiple career paths side-by-side
            </p>
          </div>
        </div>
        <div className="divide-y divide-slate-200">
          {companions.map((comp) => {
            const isCurrent = comp.id === state.id;
            const doneCount = comp.milestones.filter((m) => m.status === 'completed').length;
            return (
              <div
                key={comp.id}
                className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <span>{comp.profile.name}</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span className="font-normal text-slate-700">{comp.profile.targetRole}</span>
                  </div>
                  <div className="text-xs text-slate-500 font-mono tabular-nums">
                    {comp.profile.major} · {doneCount}/{comp.milestones.length} milestones · {comp.profile.weeklyHours}h/wk
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {isCurrent ? (
                    <span className="px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 rounded-md">
                      Active
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onSwitchCompanion(comp.id)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                    >
                      Switch
                    </button>
                  )}
                  {companions.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteCompanion(comp.id)}
                      aria-label={`Delete ${comp.profile.name} plan`}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <form onSubmit={handleSave} className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-sm font-medium text-slate-700 mb-1.5">
              Name
            </label>
            <input
              id="prof-name"
              type="text"
              required
              value={draft.name}
              onChange={(e) => setDraft({ ...draft, name: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          <div>
            <label htmlFor="prof-stage" className="block text-sm font-medium text-slate-700 mb-1.5">
              Academic Stage
            </label>
            <input
              id="prof-stage"
              type="text"
              value={draft.academicStage}
              onChange={(e) => setDraft({ ...draft, academicStage: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          <div>
            <label htmlFor="prof-major" className="block text-sm font-medium text-slate-700 mb-1.5">
              Major / Field
            </label>
            <input
              id="prof-major"
              type="text"
              required
              value={draft.major}
              onChange={(e) => setDraft({ ...draft, major: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          <div>
            <label htmlFor="prof-inst" className="block text-sm font-medium text-slate-700 mb-1.5">
              Institution
            </label>
            <input
              id="prof-inst"
              type="text"
              value={draft.institution}
              onChange={(e) => setDraft({ ...draft, institution: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-200">
          <div>
            <label htmlFor="prof-role" className="block text-sm font-medium text-slate-700 mb-1.5">
              Target Career Goal
            </label>
            <input
              id="prof-role"
              type="text"
              required
              value={draft.targetRole}
              onChange={(e) => setDraft({ ...draft, targetRole: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          <div>
            <label htmlFor="prof-horizon" className="block text-sm font-medium text-slate-700 mb-1.5">
              Target Timeline
            </label>
            <input
              id="prof-horizon"
              type="text"
              required
              value={draft.targetHorizon}
              onChange={(e) => setDraft({ ...draft, targetHorizon: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="prof-hours" className="text-sm font-medium text-slate-700">
              Weekly Career Time Budget
            </label>
            <span className="text-sm font-mono tabular-nums font-medium text-blue-700">
              {draft.weeklyHours} hrs/week
            </span>
          </div>
          <input
            id="prof-hours"
            type="range"
            min={2}
            max={25}
            step={1}
            value={draft.weeklyHours}
            onChange={(e) => setDraft({ ...draft, weeklyHours: Number(e.target.value) })}
            className="w-full accent-blue-700"
          />
        </div>

        {/* Skills Matrix */}
        <div className="space-y-3 pt-2 border-t border-slate-200">
          <div className="text-sm font-medium text-slate-700">Skills & Confidence</div>
          <div className="flex flex-wrap sm:flex-nowrap gap-2">
            <input
              type="text"
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSkill();
                }
              }}
              placeholder="Add skill..."
              className="flex-1 min-w-[160px] px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
            <select
              aria-label="Skill level"
              value={skillLevel}
              onChange={(e) => setSkillLevel(e.target.value as SkillLevel)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              {SKILL_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleAddSkill}
              className="inline-flex items-center gap-1 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </div>

          {draft.currentSkills.length > 0 && (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
              {draft.currentSkills.map((sk) => (
                <div key={sk.name} className="flex items-center justify-between px-4 py-2.5 text-sm">
                  <span className="font-medium text-slate-900">{sk.name}</span>
                  <div className="flex items-center gap-3">
                    <select
                      aria-label={`Proficiency for ${sk.name}`}
                      value={sk.level}
                      onChange={(e) =>
                        setDraft((prev) => ({
                          ...prev,
                          currentSkills: prev.currentSkills.map((item) =>
                            item.name === sk.name
                              ? { ...item, level: e.target.value as SkillLevel }
                              : item
                          ),
                        }))
                      }
                      className="text-xs border border-slate-200 rounded px-2 py-1 bg-slate-50"
                    >
                      {SKILL_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          currentSkills: prev.currentSkills.filter((item) => item.name !== sk.name),
                        }))
                      }
                      aria-label={`Remove ${sk.name}`}
                      className="text-slate-400 hover:text-red-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 pt-2 border-t border-slate-200">
          <div>
            <label htmlFor="prof-style" className="block text-sm font-medium text-slate-700 mb-1.5">
              Learning Style
            </label>
            <input
              id="prof-style"
              type="text"
              value={draft.learningStyle}
              onChange={(e) => setDraft({ ...draft, learningStyle: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          <div>
            <label htmlFor="prof-challenge" className="block text-sm font-medium text-slate-700 mb-1.5">
              Primary Blocker or Challenge
            </label>
            <input
              id="prof-challenge"
              type="text"
              value={draft.biggestChallenge}
              onChange={(e) => setDraft({ ...draft, biggestChallenge: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          <div>
            <label htmlFor="prof-motivation" className="block text-sm font-medium text-slate-700 mb-1.5">
              Core Motivation
            </label>
            <textarea
              id="prof-motivation"
              rows={2}
              value={draft.motivation}
              onChange={(e) => setDraft({ ...draft, motivation: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-200">
          <div className="flex items-center gap-3">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-red-700"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Start Fresh with New Profile</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 text-xs">
                <span className="text-red-700 font-medium">Clear local career plan?</span>
                <button
                  type="button"
                  onClick={onResetAll}
                  className="px-2.5 py-1 font-medium text-white bg-red-600 hover:bg-red-700 rounded"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1 font-medium text-slate-600 hover:text-slate-900"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            {savedNotice && <span className="text-xs font-medium text-emerald-700">Changes saved</span>}
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Save className="w-4 h-4" />
              <span>Save Profile</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
