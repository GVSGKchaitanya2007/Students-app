import React, { useState } from 'react';
import { ArrowRight, Check, Compass, Plus, X } from 'lucide-react';
import { EMPTY_PROFILE, STUDENT_PRESETS } from '../store/useCompanionStore';
import { generateCompanionRoadmap, type RoadmapApiResponse } from '../services/companionApi';
import type { SkillLevel, StudentProfile } from '../types';

interface OnboardingWizardProps {
  onComplete: (payload: RoadmapApiResponse & { profile: StudentProfile }) => void;
  onCancel?: () => void;
  activeStudentProfile?: StudentProfile;
}

const STAGE_OPTIONS = [
  'High School Senior',
  'Undergraduate Freshman',
  'Undergraduate Sophomore',
  'Undergraduate Junior',
  'Final-Year Undergraduate',
  'Master’s / Graduate Student',
  'Recent Graduate / Transitioning',
];

const SKILL_LEVELS: SkillLevel[] = ['Exploring', 'Developing', 'Proficient'];

export function OnboardingWizard({
  onComplete,
  onCancel,
  activeStudentProfile,
}: OnboardingWizardProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [profile, setProfile] = useState<StudentProfile>(EMPTY_PROFILE);
  const [skillInput, setSkillInput] = useState('');
  const [skillLevel, setSkillLevel] = useState<SkillLevel>('Developing');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const handleAddSkill = () => {
    const trimmed = skillInput.trim();
    if (!trimmed) return;
    if (profile.currentSkills.some((s) => s.name.toLowerCase() === trimmed.toLowerCase())) {
      setSkillInput('');
      return;
    }
    setProfile((prev) => ({
      ...prev,
      currentSkills: [...prev.currentSkills, { name: trimmed, level: skillLevel }],
    }));
    setSkillInput('');
  };

  const handleRemoveSkill = (name: string) => {
    setProfile((prev) => ({
      ...prev,
      currentSkills: prev.currentSkills.filter((s) => s.name !== name),
    }));
  };

  const applyPreset = (presetProfile: StudentProfile) => {
    setProfile(presetProfile);
    setError(null);
  };

  const canProceedStep1 = profile.name.trim().length > 0 && profile.major.trim().length > 0;
  const canProceedStep2 = profile.targetRole.trim().length > 0 && profile.targetHorizon.trim().length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canProceedStep1 || !canProceedStep2) {
      setError('Please complete your name, major, and target career goal.');
      return;
    }

    setError(null);
    setIsSubmitting(true);
    try {
      const result = await generateCompanionRoadmap({ profile });
      onComplete({ ...result, profile });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not build your plan. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Wayfinder
          </span>
          <div className="hidden md:flex items-center gap-6 text-sm text-slate-500">
            <span className="whitespace-nowrap shrink-0">Student Discovery</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap shrink-0">Adaptive Career Roadmap</span>
            <span aria-hidden="true">·</span>
            <span className="whitespace-nowrap shrink-0">Continuous Guidance</span>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap shrink-0">
            Step {step} of 3
          </span>
        </div>
      </header>

      {onCancel && (
        <div className="max-w-7xl w-full mx-auto px-6 pt-6">
          <button
            type="button"
            onClick={onCancel}
            className="text-sm font-medium text-blue-700 hover:text-blue-800 whitespace-nowrap"
          >
            Back to Active Plan
          </button>
        </div>
      )}

      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          {/* Left Column: Editorial introduction + study image + quick-fill presets */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-8">
            <div className="space-y-5">
              <p className="text-xs font-medium tracking-wide text-blue-700">
                Personal AI Career Companion
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance leading-tight">
                Guidance built around how you actually learn and work.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-xl">
                Tell Wayfinder where you are in school, what role you are aiming for, and how many hours you realistically have each week. Your companion builds an adaptive roadmap, remembers your blockers, and adjusts with you every week.
              </p>
            </div>

            <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 aspect-[16/9]">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/student_study_workspace_1796282391880.jpg"
                  alt="Sunlit university study desk with open notebook and laptop"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-slate-100 to-slate-200 text-slate-500 p-6">
                  <Compass className="w-8 h-8 text-blue-700" />
                  <span className="text-sm font-medium text-slate-700">Student Career Studio</span>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-200 space-y-3">
              {activeStudentProfile && (
                <button
                  type="button"
                  onClick={() =>
                    applyPreset({
                      ...activeStudentProfile,
                      targetRole: '',
                    })
                  }
                  className="w-full text-left p-3.5 rounded-lg border border-blue-200 bg-blue-50/50 hover:border-blue-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                >
                  <div className="text-sm font-semibold text-slate-900">
                    Explore a second career path for {activeStudentProfile.name}
                  </div>
                  <div className="text-xs text-slate-600 mt-0.5">
                    Keeps your major ({activeStudentProfile.major}) and skills, clears target role
                  </div>
                </button>
              )}
              <p className="text-xs font-medium text-slate-500">
                Want to explore first? Pre-fill a sample student profile, then customize anything:
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {STUDENT_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => applyPreset(preset.profile)}
                    className="text-left p-3.5 rounded-lg border border-slate-200 bg-white hover:border-blue-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
                  >
                    <div className="text-sm font-semibold text-slate-900">{preset.label}</div>
                    <div className="text-xs text-slate-500 mt-0.5 truncate">{preset.subtitle}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Interactive 3-step student profile form */}
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 flex flex-col justify-between">
            <form onSubmit={handleSubmit} className="flex flex-col h-full justify-between gap-8">
              <div>
                {/* Step indicator tabs */}
                <div className="flex items-center gap-2 p-1 bg-slate-100 rounded-lg mb-8">
                  {[
                    { num: 1 as const, label: '01. Background' },
                    { num: 2 as const, label: '02. Career Goal' },
                    { num: 3 as const, label: '03. Skills & Style' },
                  ].map((tab) => (
                    <button
                      key={tab.num}
                      type="button"
                      onClick={() => setStep(tab.num)}
                      className={`flex-1 py-2 px-3 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                        step === tab.num
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {step === 1 && (
                  <div className="space-y-5">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-slate-900">
                        Tell me about your current stage
                      </h2>
                      <p className="text-sm text-slate-500 mt-1">
                        This grounds every recommendation in your actual academic schedule.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="student-name" className="block text-sm font-medium text-slate-700 mb-1.5">
                          First & Last Name
                        </label>
                        <input
                          id="student-name"
                          type="text"
                          required
                          value={profile.name}
                          onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                          placeholder="e.g., Alex Rivera"
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                        />
                      </div>

                      <div>
                        <label htmlFor="academic-stage" className="block text-sm font-medium text-slate-700 mb-1.5">
                          Academic Stage
                        </label>
                        <select
                          id="academic-stage"
                          value={profile.academicStage}
                          onChange={(e) => setProfile({ ...profile, academicStage: e.target.value })}
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                        >
                          {STAGE_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="student-major" className="block text-sm font-medium text-slate-700 mb-1.5">
                        Major, Degree, or Focus Area
                      </label>
                      <input
                        id="student-major"
                        type="text"
                        required
                        value={profile.major}
                        onChange={(e) => setProfile({ ...profile, major: e.target.value })}
                        placeholder="e.g., Computer Science, Bioengineering, Economics"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                      />
                    </div>

                    <div>
                      <label htmlFor="student-institution" className="block text-sm font-medium text-slate-700 mb-1.5">
                        School or Program <span className="text-slate-400 font-normal">(optional)</span>
                      </label>
                      <input
                        id="student-institution"
                        type="text"
                        value={profile.institution}
                        onChange={(e) => setProfile({ ...profile, institution: e.target.value })}
                        placeholder="e.g., University of Washington"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                      />
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-5">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-slate-900">
                        Define the target you are working toward
                      </h2>
                      <p className="text-sm text-slate-500 mt-1">
                        Be as specific or exploratory as you feel today—you can evolve this anytime.
                      </p>
                    </div>

                    <div>
                      <label htmlFor="target-role" className="block text-sm font-medium text-slate-700 mb-1.5">
                        Target Career Goal or Role
                      </label>
                      <input
                        id="target-role"
                        type="text"
                        required
                        value={profile.targetRole}
                        onChange={(e) => setProfile({ ...profile, targetRole: e.target.value })}
                        placeholder="e.g., Machine Learning Systems Engineer, Product Manager, Clinical Data Analyst"
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label htmlFor="target-horizon" className="block text-sm font-medium text-slate-700 mb-1.5">
                          Target Timeline
                        </label>
                        <input
                          id="target-horizon"
                          type="text"
                          required
                          value={profile.targetHorizon}
                          onChange={(e) => setProfile({ ...profile, targetHorizon: e.target.value })}
                          placeholder="e.g., 6 months, Summer 2027 Internship"
                          className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label htmlFor="weekly-hours" className="text-sm font-medium text-slate-700">
                            Weekly Career Time Budget
                          </label>
                          <span className="text-sm font-mono tabular-nums font-medium text-blue-700">
                            {profile.weeklyHours} hrs/week
                          </span>
                        </div>
                        <input
                          id="weekly-hours"
                          type="range"
                          min={2}
                          max={25}
                          step={1}
                          value={profile.weeklyHours}
                          onChange={(e) => setProfile({ ...profile, weeklyHours: Number(e.target.value) })}
                          className="w-full accent-blue-700 mt-2"
                        />
                        <div className="flex justify-between text-xs text-slate-400 font-mono tabular-nums mt-1">
                          <span>2h</span>
                          <span>12h</span>
                          <span>25h</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label htmlFor="motivation" className="block text-sm font-medium text-slate-700 mb-1.5">
                        Why does this direction matter to you?
                      </label>
                      <textarea
                        id="motivation"
                        rows={2}
                        value={profile.motivation}
                        onChange={(e) => setProfile({ ...profile, motivation: e.target.value })}
                        placeholder="e.g., I enjoy solving tangible climate or healthcare bottlenecks with software..."
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                      />
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-5">
                    <div>
                      <h2 className="font-display text-xl font-semibold text-slate-900">
                        Your starting toolkit & habits
                      </h2>
                      <p className="text-sm text-slate-500 mt-1">
                        Knowing how you learn—and where you get stuck—helps me pace your milestones.
                      </p>
                    </div>

                    <div>
                      <label htmlFor="skill-input" className="block text-sm font-medium text-slate-700 mb-1.5">
                        Current Skills or Coursework Strengths
                      </label>
                      <div className="flex flex-wrap sm:flex-nowrap gap-2">
                        <input
                          id="skill-input"
                          type="text"
                          value={skillInput}
                          onChange={(e) => setSkillInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddSkill();
                            }
                          }}
                          placeholder="e.g., Python, Figma, Linear Algebra, Technical Writing"
                          className="flex-1 min-w-[180px] px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                        />
                        <select
                          aria-label="Skill proficiency level"
                          value={skillLevel}
                          onChange={(e) => setSkillLevel(e.target.value as SkillLevel)}
                          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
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
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          <Plus className="w-4 h-4" />
                          Add
                        </button>
                      </div>

                      {profile.currentSkills.length > 0 && (
                        <div className="mt-3 divide-y divide-slate-100 border border-slate-200 rounded-lg">
                          {profile.currentSkills.map((skill) => (
                            <div
                              key={skill.name}
                              className="flex items-center justify-between px-3.5 py-2 text-sm"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className="font-medium text-slate-900 truncate">{skill.name}</span>
                                <span aria-hidden="true" className="text-slate-300">·</span>
                                <span className="text-xs text-slate-500">{skill.level}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveSkill(skill.name)}
                                aria-label={`Remove ${skill.name}`}
                                className="p-1 text-slate-400 hover:text-slate-700 rounded"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div>
                      <label htmlFor="learning-style" className="block text-sm font-medium text-slate-700 mb-1.5">
                        How do you learn best?
                      </label>
                      <input
                        id="learning-style"
                        type="text"
                        value={profile.learningStyle}
                        onChange={(e) => setProfile({ ...profile, learningStyle: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                      />
                    </div>

                    <div>
                      <label htmlFor="biggest-challenge" className="block text-sm font-medium text-slate-700 mb-1.5">
                        What usually gets in your way?
                      </label>
                      <input
                        id="biggest-challenge"
                        type="text"
                        value={profile.biggestChallenge}
                        onChange={(e) => setProfile({ ...profile, biggestChallenge: e.target.value })}
                        className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 focus:border-blue-700"
                      />
                    </div>
                  </div>
                )}
              </div>

              {error && (
                <div className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800">
                  {error}
                </div>
              )}

              <div className="flex items-center justify-between pt-4 border-t border-slate-200 gap-4">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => (s === 3 ? 2 : 1))}
                    className="px-4 py-2.5 text-sm font-medium text-slate-600 hover:text-slate-900 rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    Back
                  </button>
                ) : (
                  <div />
                )}

                {step < 3 ? (
                  <button
                    type="button"
                    disabled={(step === 1 && !canProceedStep1) || (step === 2 && !canProceedStep2)}
                    onClick={() => setStep((s) => (s === 1 ? 2 : 3))}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    Continue
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : (
                  <button
                    type="submit"
                    disabled={isSubmitting || !canProceedStep1 || !canProceedStep2}
                    className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-400 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    {isSubmitting ? (
                      <span>Building Your Companion Plan...</span>
                    ) : (
                      <>
                        <Check className="w-4 h-4" />
                        <span>Build My Personal Plan</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
