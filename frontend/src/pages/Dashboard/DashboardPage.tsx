import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  ClipboardCheck,
  Coins,
  FilePlus2,
  FolderKanban,
  HelpCircle,
  Play,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useToast } from '../../context/ToastContext';
import { StatCard } from '../../components/dashboard/StatCard';
import { UsageChart } from '../../components/dashboard/UsageChart';
import { EmptyState } from '../../components/common/EmptyState';
import { API_CONFIG, apiClient } from '../../services/api';
import type { ActivityItem, DashboardSummary } from '../../types';

function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export const DashboardPage: React.FC = () => {
  const {
    user,
    questionBanks,
    activities,
    practiceSessionsCount,
    navigate,
    loadSampleWorkspace,
  } = useApp();
  const { showToast } = useToast();
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [serverActivities, setServerActivities] = useState<ActivityItem[]>([]);

  useEffect(() => {
    if (API_CONFIG.isDemoMode) return;
    let live = true;
    Promise.all([
      apiClient.get<DashboardSummary>('/dashboard/summary'),
      apiClient.get<{ activities: ActivityItem[] }>('/dashboard/activity'),
    ]).then(([summaryResponse, activityResponse]) => {
      if (live) { setSummary(summaryResponse.data); setServerActivities(activityResponse.data.activities); }
    }).catch((error) => showToast({ variant: 'error', title: 'Dashboard unavailable', description: error instanceof Error ? error.message : 'Could not load account activity.' }));
    return () => { live = false; };
  }, [showToast]);

  const totalQuestions = summary?.questionsGenerated ?? questionBanks.reduce((acc, b) => acc + b.questionCount, 0);
  const recentBanks = summary?.recentBanks ?? questionBanks.slice(0, 3);
  const recentActivities = API_CONFIG.isDemoMode ? activities.slice(0, 5) : serverActivities.slice(0, 5);
  const sessionCount = summary?.practiceSessionsCount ?? practiceSessionsCount;
  const isEmptyAccount = questionBanks.length === 0;

  const handleLoadSamples = () => {
    loadSampleWorkspace();
    showToast({
      variant: 'success',
      title: 'Sample Workspace Loaded',
      description: 'Added 4 sample academic question banks and demo study analytics.',
    });
  };

  return (
    <div className="space-y-8">
      {/* Welcome & Profile Banner */}
      <section className="flex flex-col md:flex-row md:items-center justify-between gap-5 rounded-2xl bg-[#151B35] border border-[#C4B5FD]/12 p-6">
        <div>
          <p className="text-xs font-medium text-[#C4B5FD]">
            {API_CONFIG.isDemoMode ? 'Demo Workspace' : 'Study Workspace'} · {user?.planName || 'Academic Standard'}
          </p>
          <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F5F3FF]">
            Welcome back, {user?.fullName || 'Student'}
          </h1>
          <p className="mt-1.5 text-sm text-[#A5A9C5]">
            {user?.institution} · Focus: {user?.targetExam}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => navigate('/generate')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-[#6D28D9] to-[#2546D3] hover:brightness-110 transition-all whitespace-nowrap shrink-0"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>Generate Questions</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('/library')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-[#F5F3FF] bg-[#10152B] border border-[#C4B5FD]/15 hover:border-[#8B5CF6]/40 transition-colors whitespace-nowrap shrink-0"
          >
            <BookOpen className="w-4 h-4 text-[#C4B5FD]" />
            <span>My Library</span>
          </button>
          {questionBanks.length > 0 && (
            <button
              type="button"
              onClick={() => navigate('/practice', { bankId: questionBanks[0].id })}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium text-[#C4B5FD] bg-[#10152B] border border-[#C4B5FD]/15 hover:border-[#8B5CF6]/40 transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4" />
              <span>Quick Practice</span>
            </button>
          )}
        </div>
      </section>

      {/* KPI Metrics Grid */}
      <section aria-label="Workspace metrics" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          index={0}
          highlight
          label="Available Credits"
          value={user?.credits ?? 0}
          sublabel="Used for question generation"
          icon={Coins}
          onClick={() => navigate('/generate')}
        />
        <StatCard
          index={1}
          label="Question Banks"
          value={summary?.questionBankCount ?? questionBanks.length}
          sublabel="Saved sets across subjects"
          icon={FolderKanban}
          onClick={() => navigate('/library')}
        />
        <StatCard
          index={2}
          label="Questions Generated"
          value={totalQuestions}
          sublabel="MCQ, Short & Long Answer"
          icon={HelpCircle}
        />
        <StatCard
          index={3}
          label="Practice Sessions"
          value={sessionCount}
          sublabel="Completed graded attempts"
          icon={ClipboardCheck}
          onClick={() => navigate('/practice')}
        />
      </section>

      {isEmptyAccount ? (
        <section className="space-y-6">
          <EmptyState
            icon={FilePlus2}
            title="Your study workspace is ready"
            description={API_CONFIG.isDemoMode ? 'You have not generated any question banks yet. Upload lecture notes or load sample academic data to preview the full interface.' : 'Upload lecture notes to create your first personalized question bank.'}
            primaryAction={{ label: 'Generate First Question Bank', onClick: () => navigate('/generate') }}
            {...(API_CONFIG.isDemoMode ? { secondaryAction: { label: 'Load Sample Demo Banks', onClick: handleLoadSamples } } : {})}
          />

          <UsageChart isEmpty />
        </section>
      ) : (
        <>
          {/* Usage Chart + Recent Activity */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7">
              <UsageChart />
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-[#151B35] border border-[#C4B5FD]/12 p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#F5F3FF]">Recent Activity</h2>
                <span className="text-xs text-[#A5A9C5] tabular-nums">
                  {recentActivities.length} events
                </span>
              </div>

              <div className="mt-4 divide-y divide-[#C4B5FD]/10">
                {recentActivities.map((item) => (
                  <div key={item.id} className="py-3.5 first:pt-1 last:pb-1">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-medium text-[#F5F3FF]">{item.title}</p>
                      <span className="text-[11px] text-[#A5A9C5] tabular-nums shrink-0">
                        {formatRelativeDate(item.timestamp)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#A5A9C5] leading-relaxed">{item.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Recently Generated Question Banks */}
          <section className="rounded-2xl bg-[#151B35] border border-[#C4B5FD]/12 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-[#F5F3FF]">
                  Recently Generated Question Banks
                </h2>
                <p className="mt-0.5 text-xs text-[#A5A9C5]">
                  Jump directly back into practice or inspect questions in your library.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/library')}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C4B5FD] hover:text-[#F5F3FF] transition-colors whitespace-nowrap shrink-0"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-4">
              {recentBanks.map((bank) => (
                <div
                  key={bank.id}
                  className="rounded-xl bg-[#10152B] border border-[#C4B5FD]/12 p-4 flex flex-col justify-between hover:border-[#8B5CF6]/35 transition-colors"
                >
                  <div>
                    <p className="text-xs text-[#C4B5FD] truncate">
                      {bank.subject} · {bank.sourceFileType}
                    </p>
                    <h3 className="mt-1.5 text-sm font-semibold text-[#F5F3FF] line-clamp-2">
                      {bank.title}
                    </h3>
                    <p className="mt-2 text-xs text-[#A5A9C5] tabular-nums">
                      {bank.questionCount} Questions · {bank.difficulty} ·{' '}
                      {formatRelativeDate(bank.createdAt)}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-[#C4B5FD]/10 flex items-center justify-between gap-2">
                    <span className="text-xs text-[#A5A9C5] tabular-nums">
                      {bank.bestScorePercent !== undefined
                        ? `Best: ${bank.bestScorePercent}%`
                        : 'Not practiced yet'}
                    </span>
                    <button
                      type="button"
                      onClick={() => navigate('/practice', { bankId: bank.id })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-[#6D28D9] hover:bg-[#8B5CF6] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Play className="w-3 h-3" />
                      <span>Practice</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
};
