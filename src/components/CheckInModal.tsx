import React, { useState } from 'react';
import { Check, X } from 'lucide-react';
import { submitCompanionCheckIn } from '../services/companionApi';
import type {
  CheckInEntry,
  CompanionInsight,
  EnergyLevel,
  RoadmapMilestone,
  StudentProfile,
} from '../types';

interface CheckInModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: StudentProfile;
  milestones: RoadmapMilestone[];
  checkIns: CheckInEntry[];
  insights: CompanionInsight[];
  onSaved: (
    entry: CheckInEntry,
    newInsight?: { category: string; observation: string },
    suggestedFocus?: string
  ) => void;
}

const ENERGY_LEVELS: EnergyLevel[] = ['Low', 'Steady', 'High'];

export function CheckInModal({
  isOpen,
  onClose,
  profile,
  milestones,
  checkIns,
  insights,
  onSaved,
}: CheckInModalProps) {
  const [energy, setEnergy] = useState<EnergyLevel>('Steady');
  const [hoursLogged, setHoursLogged] = useState<number>(2);
  const [summary, setSummary] = useState('');
  const [blocker, setBlocker] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [coachingResult, setCoachingResult] = useState<{
    mentorReply: string;
    nextSmallStep: string;
  } | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!summary.trim()) return;

    setError(null);
    setIsSubmitting(true);

    const today = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    const draftEntry: CheckInEntry = {
      id: `chk_${Date.now()}`,
      date: today,
      energy,
      hoursLogged,
      summary: summary.trim(),
      blocker: blocker.trim() || undefined,
    };

    try {
      const response = await submitCompanionCheckIn({
        profile,
        milestones,
        checkIns,
        insights,
        newCheckIn: draftEntry,
      });

      const completeEntry: CheckInEntry = {
        ...draftEntry,
        mentorReply: response.mentorReply,
        nextSmallStep: response.nextSmallStep,
      };

      onSaved(completeEntry, response.newInsight, response.suggestedFocusAdjustment);
      setCoachingResult({
        mentorReply: response.mentorReply,
        nextSmallStep: response.nextSmallStep,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save check-in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDoneAndClose = () => {
    setSummary('');
    setBlocker('');
    setEnergy('Steady');
    setHoursLogged(2);
    setCoachingResult(null);
    setError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkin-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden shadow-lg">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="checkin-modal-title" className="font-display text-lg font-semibold text-slate-900">
            Student Progress Check-In
          </h2>
          <button
            type="button"
            onClick={handleDoneAndClose}
            aria-label="Close check-in dialog"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {coachingResult ? (
          <div className="p-6 space-y-5">
            <div className="space-y-2">
              <div className="text-xs font-medium text-emerald-700">Check-in saved to memory</div>
              <p className="text-sm text-slate-800 leading-relaxed">{coachingResult.mentorReply}</p>
            </div>

            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
              <div className="text-xs font-semibold text-slate-900">Your Next 30-Minute Step</div>
              <p className="text-sm text-blue-700 font-medium">{coachingResult.nextSmallStep}</p>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleDoneAndClose}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
              >
                <Check className="w-4 h-4" />
                <span>Done</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-5">
            <div>
              <div className="text-sm font-medium text-slate-700 mb-2">Current Energy</div>
              <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-lg">
                {ENERGY_LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setEnergy(lvl)}
                    className={`py-2 text-xs font-medium rounded-md transition-colors ${
                      energy === lvl
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="chk-hours" className="text-sm font-medium text-slate-700">
                  Hours Invested Since Last Check-In
                </label>
                <span className="text-sm font-mono tabular-nums font-medium text-blue-700">
                  {hoursLogged} hrs
                </span>
              </div>
              <input
                id="chk-hours"
                type="range"
                min={0}
                max={20}
                step={0.5}
                value={hoursLogged}
                onChange={(e) => setHoursLogged(Number(e.target.value))}
                className="w-full accent-blue-700"
              />
            </div>

            <div>
              <label htmlFor="chk-summary" className="block text-sm font-medium text-slate-700 mb-1.5">
                What did you work on or learn?
              </label>
              <textarea
                id="chk-summary"
                rows={3}
                required
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="e.g., Finished setting up the dataset loader, or struggled to focus after two back-to-back lab deadlines..."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label htmlFor="chk-blocker" className="block text-sm font-medium text-slate-700 mb-1.5">
                Any friction or blocker? <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <input
                id="chk-blocker"
                type="text"
                value={blocker}
                onChange={(e) => setBlocker(e.target.value)}
                placeholder="e.g., Stuck debugging Docker builds, or midterm week exhaustion"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            {error && (
              <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={handleDoneAndClose}
                className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !summary.trim()}
                className="px-5 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                {isSubmitting ? 'Getting Coaching...' : 'Save & Get Guidance'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
