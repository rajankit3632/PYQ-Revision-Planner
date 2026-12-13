import type {
  PlanSettings,
  RevisionPlan,
  StudentProfile,
  StudyData,
  TopicAnalysisResponse,
} from '../types';

const STORAGE_KEYS = {
  ONBOARDING_DONE: 'pyq_planner_onboarding_done_v1',
  STUDY_DATA: 'pyq_planner_study_data_v1',
  TOPIC_ANALYSIS: 'pyq_planner_topic_analysis_v1',
  PLAN_SETTINGS: 'pyq_planner_plan_settings_v1',
  REVISION_PLAN: 'pyq_planner_revision_plan_v1',
  PROFILE: 'pyq_planner_profile_v1',
} as const;

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

function safeRemove(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage removal errors gracefully
  }
}

export const storage = {
  async getOnboardingDone(): Promise<boolean> {
    return safeRead<boolean>(STORAGE_KEYS.ONBOARDING_DONE, false);
  },

  async setOnboardingDone(done: boolean): Promise<void> {
    safeWrite(STORAGE_KEYS.ONBOARDING_DONE, done);
  },

  async getStudyData(): Promise<StudyData | null> {
    return safeRead<StudyData | null>(STORAGE_KEYS.STUDY_DATA, null);
  },

  async saveStudyData(data: StudyData): Promise<void> {
    safeWrite(STORAGE_KEYS.STUDY_DATA, data);
  },

  async getTopicAnalysis(): Promise<TopicAnalysisResponse | null> {
    return safeRead<TopicAnalysisResponse | null>(STORAGE_KEYS.TOPIC_ANALYSIS, null);
  },

  async saveTopicAnalysis(analysis: TopicAnalysisResponse): Promise<void> {
    safeWrite(STORAGE_KEYS.TOPIC_ANALYSIS, analysis);
  },

  async getPlanSettings(): Promise<PlanSettings | null> {
    return safeRead<PlanSettings | null>(STORAGE_KEYS.PLAN_SETTINGS, null);
  },

  async savePlanSettings(settings: PlanSettings): Promise<void> {
    safeWrite(STORAGE_KEYS.PLAN_SETTINGS, settings);
  },

  async getRevisionPlan(): Promise<RevisionPlan | null> {
    return safeRead<RevisionPlan | null>(STORAGE_KEYS.REVISION_PLAN, null);
  },

  async saveRevisionPlan(plan: RevisionPlan | null): Promise<void> {
    if (!plan) {
      safeRemove(STORAGE_KEYS.REVISION_PLAN);
      return;
    }
    safeWrite(STORAGE_KEYS.REVISION_PLAN, plan);
  },

  async getProfile(): Promise<StudentProfile> {
    return safeRead<StudentProfile>(STORAGE_KEYS.PROFILE, {
      name: '',
      targetExam: '',
    });
  },

  async saveProfile(profile: StudentProfile): Promise<void> {
    safeWrite(STORAGE_KEYS.PROFILE, profile);
  },

  async clearAll(): Promise<void> {
    Object.values(STORAGE_KEYS).forEach((key) => safeRemove(key));
  },
};
