import {
  ArrowRight,
  CalendarDays,
  Check,
  FileText,
  Flame,
  Plus,
} from 'lucide-react';
import { EditorialImage } from '../components/EditorialImage';
import {
  daysBetweenISO,
  formatDisplayDate,
  formatDuration,
  getTodayISO,
} from '../services/planGenerator';
import type {
  RevisionPlan,
  StudentProfile,
  StudyData,
  TopicAnalysisResponse,
} from '../types';

interface HomeScreenProps {
  profile: StudentProfile;
  studyData: StudyData | null;
  analysis: TopicAnalysisResponse | null;
  plan: RevisionPlan | null;
  onAddPapers: () => void;
  onOpenTopics: () => void;
  onOpenPlan: () => void;
  onOpenPlanSetup: () => void;
  onToggleTask: (dayDate: string, taskId: string) => void;
}

export function HomeScreen({
  profile,
  studyData,
  analysis,
  plan,
  onAddPapers,
  onOpenTopics,
  onOpenPlan,
  onOpenPlanSetup,
  onToggleTask,
}: HomeScreenProps) {
  const greeting = profile.name.trim()
    ? `Welcome back, ${profile.name.trim()}`
    : 'Study Hub';

  const hasPapers = Boolean(
    studyData && studyData.syllabus.trim() && studyData.pyqs.filter((p) => p.content.trim()).length >= 2
  );

  // Empty state when student hasn't added syllabus & PYQs yet
  if (!hasPapers) {
    return (
      <div className="space-y-8">
        <div>
          <p className="text-sm font-medium text-[#6B7280]">{greeting}</p>
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#1C1C1E] mt-1">
            Start your exam prep with past papers
          </h1>
        </div>

        <section className="bg-white rounded-3xl border border-[#EDE2D6] overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-5 bg-[#FDF5EC]">
            <EditorialImage
              src="/src/assets/images/empty_state_papers_1797163860993.jpg"
              alt="Open exam folder with past year question papers and orange bookmark tabs"
              fallbackTitle="Syllabus and Past Year Papers"
              className="w-full h-56 sm:h-72 lg:h-full object-cover"
            />
          </div>

          <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-center">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#1C1C1E]">
              No syllabus or PYQs added yet
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#6B7280] leading-relaxed max-w-xl">
              Paste your subject syllabus along with at least two past year question papers. We will identify the highest-frequency topics and build a daily revision plan leading up to your exam.
            </p>

            <div className="mt-6 flex flex-col sm:flex-row sm:items-center gap-3">
              <button
                type="button"
                onClick={onAddPapers}
                className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-2xl bg-[#F97316] hover:bg-[#EA580C] active:scale-[0.98] text-white font-semibold text-sm sm:text-base flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Add Syllabus &amp; PYQs</span>
              </button>
            </div>

            <div className="mt-8 pt-6 border-t border-[#F2E8DD] grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div>
                <p className="font-semibold text-[#1C1C1E]">1. Add papers</p>
                <p className="text-[#6B7280] text-xs mt-0.5">Syllabus + 2–3 PYQs</p>
              </div>
              <div>
                <p className="font-semibold text-[#1C1C1E]">2. Find repeats</p>
                <p className="text-[#6B7280] text-xs mt-0.5">Top 10 ranked topics</p>
              </div>
              <div>
                <p className="font-semibold text-[#1C1C1E]">3. Daily plan</p>
                <p className="text-[#6B7280] text-xs mt-0.5">Tailored to exam date</p>
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  // Active dashboard once syllabus & PYQs are saved
  const todayISO = getTodayISO();
  const topTopics = analysis?.topics.slice(0, 4) ?? [];
  const highPriorityCount = analysis?.topics.filter((t) => t.priority === 'High').length ?? 0;

  const allTasks = plan ? plan.days.flatMap((d) => d.tasks) : [];
  const completedTasksCount = allTasks.filter((t) => t.completed).length;
  const completionPct =
    allTasks.length > 0 ? Math.round((completedTasksCount / allTasks.length) * 100) : 0;

  const daysUntilExam = plan ? daysBetweenISO(todayISO, plan.settings.examDate) : null;
  const todayCard = plan?.days.find((d) => d.date === todayISO) ?? plan?.days.find((d) => d.date >= todayISO) ?? null;

  return (
    <div className="space-y-8">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#6B7280]">
            {greeting}
            {profile.targetExam.trim() ? ` · ${profile.targetExam.trim()}` : ''}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1C1E] mt-1">
            {studyData?.subjectName || 'Your Exam Workspace'}
          </h1>
        </div>

        <button
          type="button"
          onClick={onAddPapers}
          className="self-start sm:self-auto min-h-[44px] px-4 py-2 rounded-xl bg-white border border-[#EDE2D6] hover:border-[#F97316] text-sm font-semibold text-[#1C1C1E] flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <FileText className="w-4 h-4 text-[#F97316]" />
          <span>Edit Syllabus &amp; PYQs</span>
        </button>
      </div>

      {/* Summary metrics strip — 4-column full-width row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-[#EDE2D6] p-5">
          <p className="text-xs font-medium text-[#6B7280]">PYQ Papers</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#1C1C1E] tabular-nums mt-2">
            {studyData?.pyqs.filter((p) => p.content.trim()).length ?? 0}
          </p>
          <p className="text-xs text-[#6B7280] mt-1">
            {analysis?.totalUnits ?? 0} syllabus units
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#EDE2D6] p-5">
          <p className="text-xs font-medium text-[#6B7280]">High-Priority Topics</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#F97316] tabular-nums mt-2">
            {highPriorityCount}
          </p>
          <p className="text-xs text-[#6B7280] mt-1">
            of {analysis?.topics.length ?? 0} topics found
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#EDE2D6] p-5">
          <p className="text-xs font-medium text-[#6B7280]">Exam Countdown</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#1C1C1E] tabular-nums mt-2">
            {daysUntilExam !== null ? (daysUntilExam > 0 ? `${daysUntilExam}d` : 'Today') : '—'}
          </p>
          <p className="text-xs text-[#6B7280] mt-1">
            {plan ? formatDisplayDate(plan.settings.examDate) : 'No date set yet'}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#EDE2D6] p-5">
          <p className="text-xs font-medium text-[#6B7280]">Plan Progress</p>
          <p className="font-mono text-2xl sm:text-3xl font-semibold text-[#1C1C1E] tabular-nums mt-2">
            {plan ? `${completionPct}%` : '—'}
          </p>
          <p className="text-xs text-[#6B7280] mt-1">
            {plan ? `${completedTasksCount} of ${allTasks.length} tasks` : 'Create a plan'}
          </p>
        </div>
      </div>

      {/* Main 2-column content grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Today's Study Focus / Plan CTA */}
        <section className="lg:col-span-7 bg-white rounded-3xl border border-[#EDE2D6] p-6">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#1C1C1E]">
                {todayCard
                  ? todayCard.date === todayISO
                    ? "Today's Revision Tasks"
                    : `Next Study Day · ${formatDisplayDate(todayCard.date)}`
                  : 'Your Exam Revision Plan'}
              </h2>
              {todayCard && (
                <p className="text-xs text-[#6B7280] mt-1">
                  Day {todayCard.dayNumber} · {formatDuration(todayCard.totalMinutes)} planned
                </p>
              )}
            </div>

            {plan && (
              <button
                type="button"
                onClick={onOpenPlan}
                className="min-h-[40px] px-3 py-1.5 text-sm font-semibold text-[#F97316] hover:text-[#EA580C] flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <span>Full Plan</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
          </div>

          {todayCard ? (
            <div className="mt-5 divide-y divide-[#F2E8DD] border-t border-[#F2E8DD]">
              {todayCard.tasks.map((task) => (
                <label
                  key={task.id}
                  className="py-3.5 flex items-start gap-3.5 cursor-pointer group min-h-[52px]"
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={task.completed}
                    onClick={() => onToggleTask(todayCard.date, task.id)}
                    className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                      task.completed
                        ? 'bg-[#F97316] border-[#F97316] text-white'
                        : 'bg-white border-[#D6C8BA] group-hover:border-[#F97316]'
                    }`}
                  >
                    {task.completed && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                  </button>
                  <div className="flex-1 min-w-0">
                    <p
                      className={`text-sm font-semibold leading-snug ${
                        task.completed ? 'line-through text-[#6B7280]' : 'text-[#1C1C1E]'
                      }`}
                    >
                      {task.topicNames.join(', ')}
                    </p>
                    <p className="text-xs text-[#6B7280] mt-1">
                      {task.taskType} · {formatDuration(task.durationMinutes)} · {task.module}
                    </p>
                  </div>
                </label>
              ))}
            </div>
          ) : (
            <div className="mt-5 pt-5 border-t border-[#F2E8DD]">
              <p className="text-sm text-[#6B7280] leading-relaxed">
                Your repeated topics are ready. Pick your exam date and daily study hours to generate a day-by-day revision schedule.
              </p>
              <button
                type="button"
                onClick={onOpenPlanSetup}
                className="mt-5 min-h-[48px] px-5 py-2.5 rounded-2xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <CalendarDays className="w-4 h-4" />
                <span>Create My Revision Plan</span>
              </button>
            </div>
          )}
        </section>

        {/* Top Repeated Topics Preview */}
        <section className="lg:col-span-5 bg-white rounded-3xl border border-[#EDE2D6] p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg sm:text-xl font-bold text-[#1C1C1E]">
              Most Repeated
            </h2>
            <button
              type="button"
              onClick={onOpenTopics}
              className="min-h-[40px] px-3 py-1.5 text-sm font-semibold text-[#F97316] hover:text-[#EA580C] flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <span>All Topics</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {topTopics.length > 0 ? (
            <div className="mt-4 divide-y divide-[#F2E8DD] border-t border-[#F2E8DD]">
              {topTopics.map((topic, index) => (
                <div key={topic.id} className="py-3.5 flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#1C1C1E] leading-snug">
                      {index + 1}. {topic.name}
                    </p>
                    <p className="text-xs text-[#6B7280] mt-1 truncate">
                      {topic.module}
                      {topic.years.length > 0 ? ` · ${topic.years.join(', ')}` : ''}
                    </p>
                  </div>
                  <span className="font-mono text-sm font-semibold text-[#F97316] tabular-nums shrink-0">
                    {topic.frequency}×
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 pt-4 border-t border-[#F2E8DD]">
              <p className="text-sm text-[#6B7280]">
                Run Topic Finder to rank your syllabus chapters against past papers.
              </p>
              <button
                type="button"
                onClick={onOpenTopics}
                className="mt-4 min-h-[44px] px-4 py-2 rounded-xl bg-[#1C1C1E] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
              >
                <Flame className="w-4 h-4 text-[#F97316]" />
                <span>Open Topic Finder</span>
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
