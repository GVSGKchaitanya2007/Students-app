import { useState } from 'react';
import { CheckInModal } from './components/CheckInModal';
import { MentorView } from './components/MentorView';
import { OnboardingWizard } from './components/OnboardingWizard';
import { OverviewView } from './components/OverviewView';
import { ProfileView } from './components/ProfileView';
import { RoadmapView } from './components/RoadmapView';
import { useCompanionStore } from './store/useCompanionStore';
import type { RoadmapMilestone } from './types';

type ActiveTab = 'overview' | 'roadmap' | 'mentor' | 'profile';

export default function App() {
  const {
    state,
    companions,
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
  } = useCompanionStore();

  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [queuedMentorPrompt, setQueuedMentorPrompt] = useState<string | null>(null);

  if (!state.isOnboarded || isCreatingNew) {
    return (
      <OnboardingWizard
        onComplete={(payload) => {
          completeOnboarding(payload);
          setActiveTab('overview');
        }}
        onCancel={state.isOnboarded ? cancelCreateNew : undefined}
        activeStudentProfile={state.isOnboarded ? state.profile : undefined}
      />
    );
  }

  const handleAskMentorAboutMilestone = (milestone: RoadmapMilestone) => {
    setQueuedMentorPrompt(
      `Let's focus on my milestone "${milestone.title}" (${milestone.phase}, ~${milestone.estimatedHours} hrs). Break it down into concrete 45-minute study sessions that fit my ${state.profile.weeklyHours} hrs/week schedule and learning style.`
    );
    setActiveTab('mentor');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded"
          >
            Wayfinder
          </button>

          {/* Zone 2: 4 single-line nav links */}
          <nav aria-label="Primary" className="flex items-center gap-5 sm:gap-7 overflow-x-auto">
            {(
              [
                { id: 'overview', label: 'Overview' },
                { id: 'roadmap', label: 'Roadmap' },
                { id: 'mentor', label: 'Mentor' },
                { id: 'profile', label: 'Profile' },
              ] as const
            ).map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 ${
                    isActive
                      ? 'border-blue-700 text-slate-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary CTA button */}
          <button
            type="button"
            onClick={() => setCheckInOpen(true)}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700"
          >
            New Check-In
          </button>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8">
        {activeTab === 'overview' && (
          <OverviewView
            activeCompanionId={state.id}
            companions={companions}
            profile={state.profile}
            companionWelcome={state.companionWelcome}
            strategicFocus={state.strategicFocus}
            insights={state.insights}
            milestones={state.milestones}
            checkIns={state.checkIns}
            onSwitchCompanion={switchCompanion}
            onCreateAnother={startCreateNew}
            onOpenCheckIn={() => setCheckInOpen(true)}
            onNavigate={setActiveTab}
            onAskMentorAboutMilestone={handleAskMentorAboutMilestone}
            onUpdateMilestoneStatus={updateMilestoneStatus}
            onAddInsight={addInsight}
            onRemoveInsight={removeInsight}
          />
        )}

        {activeTab === 'roadmap' && (
          <RoadmapView
            profile={state.profile}
            milestones={state.milestones}
            checkIns={state.checkIns}
            insights={state.insights}
            onUpdateStatus={updateMilestoneStatus}
            onReplaceRoadmap={replaceRoadmap}
            onAddMilestones={addMilestones}
            onRemoveMilestone={removeMilestone}
            onAskMentor={handleAskMentorAboutMilestone}
          />
        )}

        {activeTab === 'mentor' && (
          <MentorView
            profile={state.profile}
            milestones={state.milestones}
            checkIns={state.checkIns}
            insights={state.insights}
            messages={state.messages}
            setMessages={setMessages}
            initialPrompt={queuedMentorPrompt}
            onConsumeInitialPrompt={() => setQueuedMentorPrompt(null)}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileView
            state={state}
            companions={companions}
            onSwitchCompanion={switchCompanion}
            onCreateAnother={startCreateNew}
            onDeleteCompanion={deleteCompanion}
            onUpdateProfile={updateProfile}
            onResetAll={() => {
              resetCompanion();
              setActiveTab('overview');
            }}
          />
        )}
      </main>

      <CheckInModal
        isOpen={checkInOpen}
        onClose={() => setCheckInOpen(false)}
        profile={state.profile}
        milestones={state.milestones}
        checkIns={state.checkIns}
        insights={state.insights}
        onSaved={addCheckIn}
      />
    </div>
  );
}
