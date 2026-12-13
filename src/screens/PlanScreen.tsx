import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CalendarDays,
  Check,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  daysBetweenISO,
  formatDisplayDate,
  formatDuration,
  formatShortWeekday,
  getTodayISO,
} from '../services/planGenerator';
import type {
  DailyHoursOption,
  RevisionPlan,
  RevisionPlanDay,
  StudyData,
  TaskType,
  TopicAnalysisResponse,
} from '../types';

interface PlanScreenProps {
  studyData: StudyData | null;
  analysis: TopicAnalysisResponse | null;
  plan: RevisionPlan | null;
  onAddPapers: () => void;
  onOpenPlanSetup: () => void;
  onToggleTask: (dayDate: string, taskId: string) => void;
  onRegenerateRemaining: (newDailyHours: DailyHoursOption, skipToday: boolean) => string | null;
}

type DayFilter = 'all' | 'today' | 'remaining' | 'completed';

const TASK_TYPE_STYLE: Record<TaskType, string> = {
  Learn: 'text-[#EA580C] font-semibold',
  Revise: 'text-[#1C1C1E] font-semibold',
  'Solve PYQs': 'text-[#C2410C] font-semibold',
  'Practice weak areas': 'text-[#9A3412] font-semibold',
  'Mock test / final revision': 'text-[#1C1C1E] font-bold',
};

export function PlanScreen({
  studyData,
  analysis,
  plan,
  onAddPapers,
  onOpenPlanSetup,
  onToggleTask,
  onRegenerateRemaining,
}: PlanScreenProps) {
  const todayISO = getTodayISO();
  const [dayFilter, setDayFilter] = useState<DayFilter>('all');
  const [selectedDate, setSelectedDate] = useState<string | null>(null);
  const [showRegenPanel, setShowRegenPanel] = useState(false);
  const [regenHours, setRegenHours] = useState<DailyHoursOption>(
    plan?.settings.dailyHours ?? 2
  );
  const [skipToday, setSkipToday] = useState(false);
  const [regenFeedback, setRegenFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const hasTopics = Boolean(analysis && analysis.topics.length > 0);
  const hasPapers = Boolean(
    studyData && studyData.syllabus.trim() && studyData.pyqs.filter((p) => p.content.trim()).length >= 2
  );

  const stats = useMemo(() => {
    if (!plan) return { totalTasks: 0, completedTasks: 0, pct: 0, missedPastTasks: 0 };
    const allTasks = plan.days.flatMap((d) => d.tasks);
    const completedTasks = allTasks.filter((t) => t.completed).length;
    const missedPastTasks = plan.days
      .filter((d) => d.date < todayISO)
      .flatMap((d) => d.tasks)
      .filter((t) => !t.completed).length;
    return {
      totalTasks: allTasks.length,
      completedTasks,
      pct: allTasks.length > 0 ? Math.round((completedTasks / allTasks.length) * 100) : 0,
      missedPastTasks,
    };
  }, [plan, todayISO]);

  const visibleDays = useMemo(() => {
    if (!plan) return [];
    if (selectedDate) {
      return plan.days.filter((d) => d.date === selectedDate);
    }
    return plan.days.filter((day) => {
      const allDone = day.tasks.length > 0 && day.tasks.every((t) => t.completed);
      if (dayFilter === 'today') return day.date === todayISO;
      if (dayFilter === 'remaining') return !allDone;
      if (dayFilter === 'completed') return allDone;
      return true;
    });
  }, [plan, dayFilter, selectedDate, todayISO]);

  // Empty state if no plan created yet
  if (!plan) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#1C1C1E]">
            Revision Plan
          </h1>
          <p className="text-sm sm:text-base text-[#6B7280] mt-1">
            Build a realistic day-by-day study schedule right up to your exam date.
          </p>
        </div>

        <section className="bg-white rounded-3xl border border-[#EDE2D6] p-8 sm:p-12 text-center max-w-2xl">
          <div className="w-12 h-12 rounded-2xl bg-[#FED7AA]/60 text-[#EA580C] flex items-center justify-center mx-auto">
            <CalendarDays className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#1C1C1E] mt-4">
            {hasTopics ? 'Ready to build your daily schedule' : 'Analyze your papers first'}
          </h2>
          <p className="text-sm text-[#6B7280] mt-2 max-w-md mx-auto leading-relaxed">
            {hasTopics
              ? 'We will place your highest-frequency and low-confidence topics first while respecting your daily study time and unavailable dates.'
              : 'Add your syllabus and at least two PYQs first so your revision plan prioritizes what repeats most.'}
          </p>
          <button
            type="button"
            onClick={hasTopics ? onOpenPlanSetup : onAddPapers}
            className="mt-6 min-h-[48px] px-6 py-3 rounded-2xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <CalendarDays className="w-4 h-4" />
            <span>{hasTopics ? 'Set Up Revision Plan' : hasPapers ? 'Analyze Papers' : 'Add Syllabus & PYQs'}</span>
          </button>
        </section>
      </div>
    );
  }

  const daysLeft = daysBetweenISO(todayISO, plan.settings.examDate);

  const handleConfirmRegenerate = () => {
    const err = onRegenerateRemaining(regenHours, skipToday);
    if (err) {
      setRegenFeedback({ type: 'error', text: err });
      return;
    }
    setRegenFeedback({
      type: 'success',
      text: 'Remaining schedule updated while preserving your completed tasks.',
    });
    setShowRegenPanel(false);
    setSkipToday(false);
    setSelectedDate(null);
  };

  return (
    <div className="space-y-6">
      {/* Exam Countdown Focal Hero Card */}
      <section className="bg-[#1C1C1E] text-white rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-[#FED7AA] tracking-wide">
              {plan.subjectName} · Exam on {formatDisplayDate(plan.settings.examDate)}
            </p>
            <div className="mt-2 flex items-baseline gap-3">
              <span className="font-display text-4xl sm:text-5xl font-extrabold tracking-tight tabular-nums">
                {daysLeft > 0 ? daysLeft : 0}
              </span>
              <span className="text-base sm:text-lg text-[#D1D5DB] font-medium">
                {daysLeft === 1 ? 'day until exam' : daysLeft > 1 ? 'days until exam' : 'Exam day'}
              </span>
            </div>
            <p className="text-xs text-[#9CA3AF] mt-2 tabular-nums">
              {plan.settings.dailyHours === 4 ? '4+ hrs/day' : `${plan.settings.dailyHours} ${plan.settings.dailyHours === 1 ? 'hr' : 'hrs'}/day`} · {plan.days.length} scheduled study {plan.days.length === 1 ? 'day' : 'days'}
              {plan.skippedUnavailableCount > 0
                ? ` · ${plan.skippedUnavailableCount} unavailable ${plan.skippedUnavailableCount === 1 ? 'day' : 'days'} skipped`
                : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setRegenHours(plan.settings.dailyHours);
                setShowRegenPanel((prev) => !prev);
                setRegenFeedback(null);
              }}
              className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Regenerate Remaining Plan</span>
            </button>

            <button
              type="button"
              onClick={onOpenPlanSetup}
              className="min-h-[46px] px-4 py-2.5 rounded-2xl bg-white/10 hover:bg-white/15 text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Edit Setup</span>
            </button>
          </div>
        </div>

        {/* Plan Completion Progress Bar */}
        <div className="mt-6 pt-5 border-t border-white/10">
          <div className="flex items-center justify-between text-xs sm:text-sm mb-2">
            <span className="text-[#E5E7EB] font-medium">Plan Completion</span>
            <span className="font-mono font-semibold text-white tabular-nums">
              {stats.completedTasks} / {stats.totalTasks} tasks · {stats.pct}%
            </span>
          </div>
          <div
            className="h-2.5 rounded-full bg-white/15 overflow-hidden"
            role="progressbar"
            aria-valuenow={stats.pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Revision plan completion progress"
          >
            <div
              className="h-full rounded-full bg-[#F97316] transition-all duration-300"
              style={{ width: `${stats.pct}%` }}
            />
          </div>
        </div>
      </section>

      {/* Inline Regenerate Remaining Plan Adjustment Panel */}
      {showRegenPanel && (
        <section className="bg-white rounded-3xl border border-[#F97316] p-5 sm:p-6 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display text-base font-bold text-[#1C1C1E]">
                Regenerate Remaining Plan
              </h2>
              <p className="text-xs text-[#6B7280] mt-0.5 leading-relaxed">
                Completed tasks stay checked off. Any missed or remaining topics will be smoothly redistributed from today until {formatDisplayDate(plan.settings.examDate)}.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div>
              <p className="text-xs font-semibold text-[#1C1C1E] mb-2">Daily Study Time</p>
              <div className="inline-flex items-center p-1 rounded-xl bg-[#F5EAE0]">
                {([1, 2, 3, 4] as DailyHoursOption[]).map((hr) => (
                  <button
                    key={hr}
                    type="button"
                    onClick={() => setRegenHours(hr)}
                    className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                      regenHours === hr
                        ? 'bg-white text-[#1C1C1E] shadow-xs'
                        : 'text-[#6B7280] hover:text-[#1C1C1E]'
                    }`}
                  >
                    {hr === 4 ? '4+ hrs' : `${hr} ${hr === 1 ? 'hr' : 'hrs'}`}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-center gap-2.5 min-h-[44px] cursor-pointer sm:pt-5">
              <input
                type="checkbox"
                checked={skipToday}
                onChange={(e) => setSkipToday(e.target.checked)}
                className="w-4 h-4 accent-[#F97316] rounded"
              />
              <span className="text-sm text-[#1C1C1E]">Mark today unavailable &amp; start tomorrow</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleConfirmRegenerate}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
            >
              Recalculate Remaining Days
            </button>
            <button
              type="button"
              onClick={() => setShowRegenPanel(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl text-sm font-semibold text-[#6B7280] hover:text-[#1C1C1E] cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </section>
      )}

      {/* Feedback Banner */}
      {regenFeedback && (
        <div
          role={regenFeedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-2xl px-4 py-3 text-sm font-medium flex items-center gap-2.5 ${
            regenFeedback.type === 'error'
              ? 'bg-[#FFF1EE] border border-[#FDBA74] text-[#9A3412]'
              : 'bg-white border border-[#EDE2D6] text-[#1C1C1E]'
          }`}
        >
          {regenFeedback.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-[#EA580C] shrink-0" />
          ) : (
            <Check className="w-4 h-4 text-[#F97316] shrink-0" />
          )}
          <span>{regenFeedback.text}</span>
        </div>
      )}

      {/* Missed days gentle nudge */}
      {stats.missedPastTasks > 0 && !showRegenPanel && (
        <div className="rounded-2xl bg-[#FFF3E6] border border-[#FED7AA] px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-sm text-[#9A3412]">
            You have <strong className="tabular-nums">{stats.missedPastTasks}</strong> unfinished {stats.missedPastTasks === 1 ? 'task' : 'tasks'} from earlier days.
          </p>
          <button
            type="button"
            onClick={() => setShowRegenPanel(true)}
            className="self-start sm:self-auto min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#F97316] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Rebalance Schedule
          </button>
        </div>
      )}

      {/* Horizontal Date Scroller & Filter Tabs */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div
            className="inline-flex items-center p-1 rounded-2xl bg-[#F5EAE0] overflow-x-auto"
            role="group"
            aria-label="Filter study days"
          >
            {(
              [
                { id: 'all', label: 'All Days' },
                { id: 'today', label: 'Today' },
                { id: 'remaining', label: 'Remaining' },
                { id: 'completed', label: 'Completed' },
              ] as { id: DayFilter; label: string }[]
            ).map((tab) => {
              const active = !selectedDate && dayFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setSelectedDate(null);
                    setDayFilter(tab.id);
                  }}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer ${
                    active
                      ? 'bg-white text-[#1C1C1E] shadow-xs'
                      : 'text-[#6B7280] hover:text-[#1C1C1E]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {selectedDate && (
            <button
              type="button"
              onClick={() => setSelectedDate(null)}
              className="min-h-[38px] px-3 text-xs font-semibold text-[#F97316] hover:text-[#EA580C] cursor-pointer whitespace-nowrap"
            >
              Show all days
            </button>
          )}
        </div>

        {/* Horizontal Day Jump Scroller */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {plan.days.map((day) => {
            const { weekday, day: dayNum } = formatShortWeekday(day.date);
            const isToday = day.date === todayISO;
            const isSelected = selectedDate === day.date;
            const dayDone = day.tasks.length > 0 && day.tasks.every((t) => t.completed);

            return (
              <button
                key={`jump-${day.date}`}
                type="button"
                onClick={() => setSelectedDate(isSelected ? null : day.date)}
                className={`min-w-[54px] min-h-[58px] px-2.5 py-2 rounded-2xl border flex flex-col items-center justify-center shrink-0 transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#1C1C1E] border-[#1C1C1E] text-white'
                    : isToday
                    ? 'bg-[#FFF3E6] border-[#F97316] text-[#1C1C1E]'
                    : dayDone
                    ? 'bg-white border-[#EDE2D6] text-[#6B7280]'
                    : 'bg-white border-[#EDE2D6] text-[#1C1C1E] hover:border-[#F97316]'
                }`}
              >
                <span className={`text-[11px] font-medium ${isSelected ? 'text-[#FED7AA]' : 'text-[#6B7280]'}`}>
                  {weekday}
                </span>
                <span className="font-mono text-sm font-bold tabular-nums mt-0.5">
                  {dayNum}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Daily Plan Cards */}
      {visibleDays.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#EDE2D6] p-8 text-center">
          <p className="text-sm font-semibold text-[#1C1C1E]">
            {dayFilter === 'today'
              ? 'No study sessions scheduled for today.'
              : 'No study days match this filter.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedDate(null);
              setDayFilter('all');
            }}
            className="mt-3 min-h-[44px] px-4 py-2 text-sm font-semibold text-[#F97316] hover:text-[#EA580C] cursor-pointer"
          >
            View all scheduled days
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {visibleDays.map((day: RevisionPlanDay) => {
            const isToday = day.date === todayISO;
            const completedOnDay = day.tasks.filter((t) => t.completed).length;
            const allDone = day.tasks.length > 0 && completedOnDay === day.tasks.length;

            return (
              <article
                key={day.date}
                className={`rounded-3xl border p-5 sm:p-6 transition-colors ${
                  isToday
                    ? 'bg-white border-[#F97316] ring-2 ring-[#F97316]/20'
                    : 'bg-white border-[#EDE2D6]'
                }`}
              >
                {/* Card Header */}
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-semibold text-[#F97316] tabular-nums">
                        Day {day.dayNumber}
                      </span>
                      {isToday && (
                        <>
                          <span className="text-[#D6C8BA]" aria-hidden="true">·</span>
                          <span className="font-semibold text-[#EA580C]">Today</span>
                        </>
                      )}
                      {allDone && (
                        <>
                          <span className="text-[#D6C8BA]" aria-hidden="true">·</span>
                          <span className="font-semibold text-[#6B7280]">Completed</span>
                        </>
                      )}
                    </div>
                    <h2 className="font-display text-lg font-bold text-[#1C1C1E] mt-0.5">
                      {formatDisplayDate(day.date)}
                    </h2>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="font-mono text-sm font-semibold text-[#1C1C1E] tabular-nums">
                      {formatDuration(day.totalMinutes)}
                    </p>
                    <p className="text-xs text-[#6B7280] tabular-nums">
                      {completedOnDay}/{day.tasks.length} done
                    </p>
                  </div>
                </div>

                {/* Day Tasks */}
                <div className="mt-4 divide-y divide-[#F2E8DD] border-t border-[#F2E8DD]">
                  {day.tasks.map((task) => (
                    <div
                      key={task.id}
                      className="py-3.5 flex items-start gap-3"
                    >
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={task.completed}
                        aria-label={`Mark ${task.topicNames.join(', ')} (${task.taskType}) as ${task.completed ? 'incomplete' : 'complete'}`}
                        onClick={() => onToggleTask(day.date, task.id)}
                        className="min-h-[44px] min-w-[44px] -ml-2 -mt-2 flex items-center justify-center shrink-0 cursor-pointer group"
                      >
                        <span
                          className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-colors ${
                            task.completed
                              ? 'bg-[#F97316] border-[#F97316] text-white'
                              : 'bg-white border-[#D6C8BA] group-hover:border-[#F97316]'
                          }`}
                        >
                          {task.completed && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                        </span>
                      </button>

                      <div className="flex-1 min-w-0">
                        <p
                          className={`text-sm font-semibold leading-snug ${
                            task.completed ? 'line-through text-[#6B7280]' : 'text-[#1C1C1E]'
                          }`}
                        >
                          {task.topicNames.join(', ')}
                        </p>

                        <p className="text-xs text-[#6B7280] mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                          <span className={TASK_TYPE_STYLE[task.taskType]}>
                            {task.taskType}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {formatDuration(task.durationMinutes)}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">{task.module}</span>
                        </p>

                        {task.note && !task.completed && (
                          <p className="text-xs text-[#6B7280] mt-1.5 leading-relaxed">
                            {task.note}
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
