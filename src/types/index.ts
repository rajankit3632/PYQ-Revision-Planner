export type TabId = 'home' | 'topics' | 'plan' | 'profile';

export type ScreenRoute =
  | { type: 'tab'; tab: TabId }
  | { type: 'add-papers' }
  | { type: 'plan-setup' };

export interface PYQPaper {
  id: string;
  title: string;
  content: string;
}

export interface StudyData {
  subjectName: string;
  syllabus: string;
  pyqs: PYQPaper[];
  updatedAt: string;
}

export type TopicPriority = 'High' | 'Medium' | 'Low';

export interface TopicMatchSnippet {
  paperTitle: string;
  excerpt: string;
}

export interface TopicResult {
  id: string;
  name: string;
  module: string;
  frequency: number;
  years: string[];
  priority: TopicPriority;
  matchedKeywords: string[];
  snippets: TopicMatchSnippet[];
}

export interface TopicAnalysisResponse {
  topics: TopicResult[];
  analyzedAt: string;
  totalPapers: number;
  totalUnits: number;
  provider: 'local-heuristic' | 'remote-ai';
}

export interface TopicAnalysisService {
  analyze(studyData: StudyData): Promise<TopicAnalysisResponse>;
}

export type ConfidenceLevel = 'Low' | 'Medium' | 'High';

export type DailyHoursOption = 1 | 2 | 3 | 4;

export type TaskType =
  | 'Learn'
  | 'Revise'
  | 'Solve PYQs'
  | 'Practice weak areas'
  | 'Mock test / final revision';

export interface RevisionTask {
  id: string;
  topicIds: string[];
  topicNames: string[];
  module: string;
  taskType: TaskType;
  durationMinutes: number;
  completed: boolean;
  note?: string;
}

export interface RevisionPlanDay {
  date: string; // YYYY-MM-DD
  dayNumber: number;
  totalMinutes: number;
  tasks: RevisionTask[];
}

export interface PlanSettings {
  examDate: string; // YYYY-MM-DD
  dailyHours: DailyHoursOption;
  topicConfidence: Record<string, ConfidenceLevel>;
  unavailableDates: string[]; // YYYY-MM-DD[]
}

export interface RevisionPlan {
  id: string;
  subjectName: string;
  createdAt: string;
  updatedAt: string;
  settings: PlanSettings;
  days: RevisionPlanDay[];
  skippedUnavailableCount: number;
}

export interface StudentProfile {
  name: string;
  targetExam: string;
}
