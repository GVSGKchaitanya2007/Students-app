import React, { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { streamCompanionChat } from '../services/companionApi';
import type {
  ChatMessage,
  CheckInEntry,
  CompanionInsight,
  RoadmapMilestone,
  StudentProfile,
} from '../types';

interface MentorViewProps {
  profile: StudentProfile;
  milestones: RoadmapMilestone[];
  checkIns: CheckInEntry[];
  insights: CompanionInsight[];
  messages: ChatMessage[];
  setMessages: (updater: ChatMessage[] | ((prev: ChatMessage[]) => ChatMessage[])) => void;
  initialPrompt?: string | null;
  onConsumeInitialPrompt?: () => void;
}

export function MentorView({
  profile,
  milestones,
  checkIns,
  insights,
  messages,
  setMessages,
  initialPrompt,
  onConsumeInitialPrompt,
}: MentorViewProps) {
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const activeMilestone =
    milestones.find((m) => m.status === 'in_progress') ??
    milestones.find((m) => m.status === 'up_next');

  const quickPrompts = [
    activeMilestone
      ? `Break down "${activeMilestone.title}" into 45-minute study sessions for this week.`
      : `What should my top priority be this week for ${profile.targetRole}?`,
    `Run a 3-question mock interview tailored to ${profile.targetRole} and critique my answers.`,
    `Help me work around my main blocker: ${profile.biggestChallenge}`,
    `Review my current skills and tell me the fastest portfolio proof I can build in 2 weeks.`,
  ];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isStreaming]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isStreaming) return;

    setError(null);
    const now = new Date().toISOString();
    const userMsg: ChatMessage = {
      id: `msg_u_${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: now,
    };
    const assistantMsgId = `msg_a_${Date.now() + 1}`;
    const placeholderAssistant: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      timestamp: now,
    };

    const historySnapshot = [...messages];
    setMessages((prev) => [...prev, userMsg, placeholderAssistant]);
    setInput('');
    setIsStreaming(true);

    try {
      await streamCompanionChat({
        profile,
        milestones,
        checkIns,
        insights,
        history: historySnapshot,
        message: trimmed,
        onChunk: (chunkText) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId ? { ...m, content: m.content + chunkText } : m
            )
          );
        },
      });
    } catch (err) {
      const errMessage = err instanceof Error ? err.message : 'Unable to reach your mentor right now.';
      setError(errMessage);
      setMessages((prev) =>
        prev.filter((m) => !(m.id === assistantMsgId && m.content.trim() === ''))
      );
    } finally {
      setIsStreaming(false);
    }
  };

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim() && !isStreaming) {
      const prompt = initialPrompt;
      onConsumeInitialPrompt?.();
      void sendMessage(prompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Main Streaming Mentor Conversation */}
      <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl flex flex-col h-[calc(100vh-12rem)] min-h-[540px]">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-lg font-semibold text-slate-900">
              Wayfinder Mentor Session
            </h1>
            <p className="text-xs text-slate-500">
              Grounded in your {profile.major} background, {profile.weeklyHours}h/week schedule, and {checkIns.length} logged check-{checkIns.length === 1 ? 'in' : 'ins'}
            </p>
          </div>
        </div>

        {/* Message List */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div className="text-xs text-slate-400 mb-1">
                  {isUser ? profile.name : 'Wayfinder'}
                </div>
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-50 border border-slate-200 text-slate-800'
                  }`}
                >
                  {msg.content || (isStreaming && !isUser ? 'Thinking through your context...' : '')}
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>

        {/* Contextual Quick Prompts + Input Bar */}
        <div className="border-t border-slate-200 p-4 space-y-3 bg-slate-50/70 rounded-b-xl">
          <div className="flex flex-wrap gap-2">
            {quickPrompts.map((qp) => (
              <button
                key={qp}
                type="button"
                disabled={isStreaming}
                onClick={() => void sendMessage(qp)}
                className="text-left px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-blue-700 hover:text-blue-700 rounded-md transition-colors disabled:opacity-50"
              >
                {qp}
              </button>
            ))}
          </div>

          {error && (
            <div className="p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={isStreaming}
              placeholder="Ask for a study breakdown, resume critique, mock interview, or schedule reset..."
              className="flex-1 px-4 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
            <button
              type="submit"
              disabled={isStreaming || !input.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Send className="w-4 h-4" />
              <span>{isStreaming ? 'Replying...' : 'Send'}</span>
            </button>
          </form>
        </div>
      </section>

      {/* Right Context Panel: Live Grounding Summary */}
      <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl divide-y divide-slate-200">
        <div className="p-5">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Active Context Used
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Every reply draws directly from your current student profile and memory.
          </p>
        </div>

        <div className="p-5 space-y-3 text-sm">
          <div>
            <div className="text-xs text-slate-500">Target Career Goal</div>
            <div className="font-medium text-slate-900 mt-0.5">{profile.targetRole}</div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Weekly Bandwidth</div>
            <div className="font-mono tabular-nums text-slate-900 mt-0.5">
              {profile.weeklyHours} hrs/week · {profile.targetHorizon}
            </div>
          </div>
          {activeMilestone && (
            <div>
              <div className="text-xs text-slate-500">Current Focus Milestone</div>
              <div className="font-medium text-blue-700 mt-0.5">{activeMilestone.title}</div>
            </div>
          )}
        </div>

        <div className="p-5 space-y-2.5">
          <div className="text-xs font-semibold text-slate-900">Remembered Patterns</div>
          {insights.length === 0 ? (
            <p className="text-xs text-slate-500">No observations recorded yet.</p>
          ) : (
            <ul className="space-y-2 text-xs text-slate-600">
              {insights.slice(0, 4).map((ins) => (
                <li key={ins.id} className="leading-relaxed">
                  <span className="font-medium text-slate-800">{ins.category}: </span>
                  {ins.observation}
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>
    </div>
  );
}
