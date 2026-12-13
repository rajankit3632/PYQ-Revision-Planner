/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { AddPapersScreen } from './screens/AddPapersScreen';
import { HomeScreen } from './screens/HomeScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { PlanScreen } from './screens/PlanScreen';
import { PlanSetupScreen } from './screens/PlanSetupScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { TopicsScreen } from './screens/TopicsScreen';
import {
  generateRevisionPlan,
  getTodayISO,
  regenerateRemainingPlan,
} from './services/planGenerator';
import { getSampleStudyData } from './services/sampleData';
import { topicAnalysisService } from './services/topicAnalyzer';
import { storage } from './storage/storage';
import type {
  DailyHoursOption,
  PlanSettings,
  RevisionPlan,
  ScreenRoute,
  StudentProfile,
  StudyData,
  TabId,
  TopicAnalysisResponse,
} from './types';

export default function App() {
  const [hydrated, setHydrated] = useState(false);
  const [onboardingDone, setOnboardingDone] = useState(false);
  const [route, setRoute] = useState<ScreenRoute>({ type: 'tab', tab: 'home' });

  const [profile, setProfile] = useState<StudentProfile>({ name: '', targetExam: '' });
  const [studyData, setStudyData] = useState<StudyData | null>(null);
  const [analysis, setAnalysis] = useState<TopicAnalysisResponse | null>(null);
  const [planSettings, setPlanSettings] = useState<PlanSettings | null>(null);
  const [plan, setPlan] = useState<RevisionPlan | null>(null);

  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  // Hydrate all saved local state on mount
  useEffect(() => {
    let active = true;
    async function load() {
      const [done, savedProfile, savedStudy, savedAnalysis, savedSettings, savedPlan] =
        await Promise.all([
          storage.getOnboardingDone(),
          storage.getProfile(),
          storage.getStudyData(),
          storage.getTopicAnalysis(),
          storage.getPlanSettings(),
          storage.getRevisionPlan(),
        ]);

      if (!active) return;
      setOnboardingDone(done);
      setProfile(savedProfile);
      setStudyData(savedStudy);
      setAnalysis(savedAnalysis);
      setPlanSettings(savedSettings);
      setPlan(savedPlan);
      setHydrated(true);
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const runTopicAnalysis = useCallback(async (data: StudyData) => {
    setAnalysisLoading(true);
    setAnalysisError(null);
    try {
      const result = await topicAnalysisService.analyze(data);
      setAnalysis(result);
      await storage.saveTopicAnalysis(result);
    } catch (err) {
      setAnalysisError(
        err instanceof Error ? err.message : 'Unable to analyze syllabus and PYQs right now.'
      );
    } finally {
      setAnalysisLoading(false);
    }
  }, []);

  const handleGetStarted = async () => {
    setOnboardingDone(true);
    await storage.setOnboardingDone(true);
    setRoute({ type: 'tab', tab: 'home' });
  };

  const handleTrySampleFromOnboarding = async () => {
    const sample = getSampleStudyData();
    setOnboardingDone(true);
    setStudyData(sample);
    await Promise.all([
      storage.setOnboardingDone(true),
      storage.saveStudyData(sample),
    ]);
    setRoute({ type: 'tab', tab: 'topics' });
    await runTopicAnalysis(sample);
  };

  const handleSavePapers = async (data: StudyData) => {
    setStudyData(data);
    await storage.saveStudyData(data);
    setRoute({ type: 'tab', tab: 'topics' });
    await runTopicAnalysis(data);
  };

  const handleGeneratePlan = async (settings: PlanSettings) => {
    if (!analysis || analysis.topics.length === 0) return;
    const result = generateRevisionPlan(
      studyData?.subjectName || 'Exam Revision Plan',
      analysis.topics,
      settings
    );
    if (result.plan) {
      setPlanSettings(settings);
      setPlan(result.plan);
      await Promise.all([
        storage.savePlanSettings(settings),
        storage.saveRevisionPlan(result.plan),
      ]);
      setRoute({ type: 'tab', tab: 'plan' });
    }
  };

  const handleToggleTask = async (dayDate: string, taskId: string) => {
    if (!plan) return;
    const updatedPlan: RevisionPlan = {
      ...plan,
      updatedAt: new Date().toISOString(),
      days: plan.days.map((day) => {
        if (day.date !== dayDate) return day;
        return {
          ...day,
          tasks: day.tasks.map((task) =>
            task.id === taskId ? { ...task, completed: !task.completed } : task
          ),
        };
      }),
    };
    setPlan(updatedPlan);
    await storage.saveRevisionPlan(updatedPlan);
  };

  const handleRegenerateRemaining = (
    newDailyHours: DailyHoursOption,
    skipToday: boolean
  ): string | null => {
    if (!plan || !analysis) return 'No active plan found.';
    const todayISO = getTodayISO();
    const updatedUnavailable = skipToday
      ? Array.from(new Set([...plan.settings.unavailableDates, todayISO])).sort()
      : plan.settings.unavailableDates.filter((d) => d !== todayISO);

    const updatedSettings: PlanSettings = {
      ...plan.settings,
      dailyHours: newDailyHours,
      unavailableDates: updatedUnavailable,
    };

    const result = regenerateRemainingPlan(plan, analysis.topics, updatedSettings);
    if (result.error || !result.plan) {
      return result.error || 'Could not regenerate remaining plan.';
    }

    setPlanSettings(updatedSettings);
    setPlan(result.plan);
    void storage.savePlanSettings(updatedSettings);
    void storage.saveRevisionPlan(result.plan);
    return null;
  };

  const handleSaveProfile = async (updated: StudentProfile) => {
    setProfile(updated);
    await storage.saveProfile(updated);
  };

  const handleResetAllData = async () => {
    await storage.clearAll();
    setStudyData(null);
    setAnalysis(null);
    setPlanSettings(null);
    setPlan(null);
    setProfile({ name: '', targetExam: '' });
    setAnalysisError(null);
    setOnboardingDone(true);
    await storage.setOnboardingDone(true);
    setRoute({ type: 'tab', tab: 'home' });
  };

  const handleSelectTab = (tab: TabId) => {
    setRoute({ type: 'tab', tab });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const hasTopics = Boolean(analysis && analysis.topics.length > 0);
  const primaryActionLabel = !studyData
    ? 'Add Papers'
    : !plan && hasTopics
    ? 'Create Plan'
    : 'Edit Papers';

  const handleHeaderPrimaryAction = () => {
    if (!studyData) {
      setRoute({ type: 'add-papers' });
    } else if (!plan && hasTopics) {
      setRoute({ type: 'plan-setup' });
    } else {
      setRoute({ type: 'add-papers' });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!hydrated) {
    return (
      <div className="min-h-dvh bg-[#FFF8F0] flex items-center justify-center">
        <p className="text-sm font-medium text-[#6B7280]">Loading PYQ Revision Planner…</p>
      </div>
    );
  }

  if (!onboardingDone) {
    return (
      <OnboardingScreen
        onGetStarted={handleGetStarted}
        onTrySample={handleTrySampleFromOnboarding}
      />
    );
  }

  return (
    <AppShell
      route={route}
      onSelectTab={handleSelectTab}
      onPrimaryAction={handleHeaderPrimaryAction}
      primaryActionLabel={primaryActionLabel}
    >
      {route.type === 'add-papers' && (
        <AddPapersScreen
          initialData={studyData}
          onSaveAndContinue={handleSavePapers}
          onCancel={() => setRoute({ type: 'tab', tab: 'home' })}
        />
      )}

      {route.type === 'plan-setup' && (
        <PlanSetupScreen
          topics={analysis?.topics ?? []}
          initialSettings={planSettings}
          onGeneratePlan={handleGeneratePlan}
          onCancel={() => setRoute({ type: 'tab', tab: plan ? 'plan' : 'topics' })}
        />
      )}

      {route.type === 'tab' && route.tab === 'home' && (
        <HomeScreen
          profile={profile}
          studyData={studyData}
          analysis={analysis}
          plan={plan}
          onAddPapers={() => setRoute({ type: 'add-papers' })}
          onOpenTopics={() => handleSelectTab('topics')}
          onOpenPlan={() => handleSelectTab('plan')}
          onOpenPlanSetup={() => setRoute({ type: 'plan-setup' })}
          onToggleTask={handleToggleTask}
        />
      )}

      {route.type === 'tab' && route.tab === 'topics' && (
        <TopicsScreen
          studyData={studyData}
          analysis={analysis}
          isLoading={analysisLoading}
          error={analysisError}
          onRetryAnalysis={() => {
            if (studyData) {
              void runTopicAnalysis(studyData);
            }
          }}
          onAddPapers={() => setRoute({ type: 'add-papers' })}
          onCreatePlan={() => setRoute({ type: 'plan-setup' })}
        />
      )}

      {route.type === 'tab' && route.tab === 'plan' && (
        <PlanScreen
          studyData={studyData}
          analysis={analysis}
          plan={plan}
          onAddPapers={() => setRoute({ type: 'add-papers' })}
          onOpenPlanSetup={() => setRoute({ type: 'plan-setup' })}
          onToggleTask={handleToggleTask}
          onRegenerateRemaining={handleRegenerateRemaining}
        />
      )}

      {route.type === 'tab' && route.tab === 'profile' && (
        <ProfileScreen
          profile={profile}
          studyData={studyData}
          analysis={analysis}
          plan={plan}
          onSaveProfile={handleSaveProfile}
          onReplayOnboarding={() => setOnboardingDone(false)}
          onResetAllData={handleResetAllData}
        />
      )}
    </AppShell>
  );
}
