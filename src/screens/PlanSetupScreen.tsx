import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Clock,
  Plus,
  X,
} from 'lucide-react';
import {
  addDaysISO,
  formatDisplayDate,
  getTodayISO,
  parseLocalDate,
  validatePlanWindow,
} from '../services/planGenerator';
import type {
  ConfidenceLevel,
  DailyHoursOption,
  PlanSettings,
  TopicResult,
} from '../types';

interface PlanSetupScreenProps {
  topics: TopicResult[];
  initialSettings: PlanSettings | null;
  onGeneratePlan: (settings: PlanSettings) => void;
  onCancel: () => void;
}

const DAILY_HOUR_OPTIONS: { value: DailyHoursOption; label: string; detail: string }[] = [
  { value: 1, label: '1 hour', detail: 'Light daily review' },
  { value: 2, label: '2 hours', detail: 'Steady exam pace' },
  { value: 3, label: '3 hours', detail: 'Focused sprint' },
  { value: 4, label: '4+ hours', detail: 'Intensive prep' },
];

const CONFIDENCE_OPTIONS: ConfidenceLevel[] = ['Low', 'Medium', 'High'];

export function PlanSetupScreen({
  topics,
  initialSettings,
  onGeneratePlan,
  onCancel,
}: PlanSetupScreenProps) {
  const todayISO = getTodayISO();
  const defaultExamDate = initialSettings?.examDate && initialSettings.examDate > todayISO
    ? initialSettings.examDate
    : addDaysISO(todayISO, 12);

  const [examDate, setExamDate] = useState(defaultExamDate);
  const [dailyHours, setDailyHours] = useState<DailyHoursOption>(
    initialSettings?.dailyHours ?? 2
  );
  const [topicConfidence, setTopicConfidence] = useState<Record<string, ConfidenceLevel>>(() => {
    const map: Record<string, ConfidenceLevel> = {};
    for (const topic of topics.slice(0, 10)) {
      map[topic.id] = initialSettings?.topicConfidence?.[topic.id] ?? 'Medium';
    }
    return map;
  });
  const [unavailableDates, setUnavailableDates] = useState<string[]>(
    () => (initialSettings?.unavailableDates ?? []).filter((d) => d >= todayISO).sort()
  );
  const [dateToAdd, setDateToAdd] = useState('');
  const [submitError, setSubmitError] = useState<string | null>(null);

  const currentSettings: PlanSettings = useMemo(
    () => ({
      examDate,
      dailyHours,
      topicConfidence,
      unavailableDates,
    }),
    [examDate, dailyHours, topicConfidence, unavailableDates]
  );

  const liveValidation = useMemo(
    () => validatePlanWindow(currentSettings, todayISO),
    [currentSettings, todayISO]
  );

  const handleAddUnavailableDate = () => {
    if (!dateToAdd) return;
    if (dateToAdd < todayISO || (examDate && dateToAdd >= examDate)) {
      setSubmitError('Unavailable dates should be between today and the day before your exam.');
      return;
    }
    if (!unavailableDates.includes(dateToAdd)) {
      setUnavailableDates((prev) => [...prev, dateToAdd].sort());
    }
    setDateToAdd('');
    setSubmitError(null);
  };

  const handleSkipSundays = () => {
    if (!examDate || examDate <= todayISO) return;
    const sundays: string[] = [];
    let cursor = todayISO;
    while (cursor < examDate) {
      if (parseLocalDate(cursor).getDay() === 0) {
        sundays.push(cursor);
      }
      cursor = addDaysISO(cursor, 1);
    }
    setUnavailableDates((prev) => Array.from(new Set([...prev, ...sundays])).sort());
    setSubmitError(null);
  };

  const handleRemoveUnavailableDate = (date: string) => {
    setUnavailableDates((prev) => prev.filter((d) => d !== date));
    setSubmitError(null);
  };

  const handleConfidenceChange = (topicId: string, level: ConfidenceLevel) => {
    setTopicConfidence((prev) => ({ ...prev, [topicId]: level }));
  };

  const handleSubmit = () => {
    if (!liveValidation.valid) {
      setSubmitError(liveValidation.error || 'Please review your exam date and study availability.');
      return;
    }
    setSubmitError(null);
    onGeneratePlan(currentSettings);
  };

  const topTopics = topics.slice(0, 10);

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Go back"
          className="min-h-[44px] min-w-[44px] rounded-xl bg-white border border-[#EDE2D6] hover:border-[#1C1C1E] flex items-center justify-center text-[#1C1C1E] transition-colors cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1C1C1E]">
            Plan Setup
          </h1>
          <p className="text-sm text-[#6B7280] mt-0.5">
            Set your exam date, daily study budget, and confidence per topic.
          </p>
        </div>
      </div>

      {/* Inline Validation Alert */}
      {(submitError || !liveValidation.valid) && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FFF1EE] border border-[#FDBA74] px-4 py-3.5 flex items-start gap-3 text-sm text-[#9A3412]"
        >
          <AlertCircle className="w-5 h-5 text-[#EA580C] shrink-0 mt-0.5" />
          <p className="font-medium">{submitError || liveValidation.error}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Exam Date, Daily Time, Unavailable Dates */}
        <div className="lg:col-span-6 space-y-6">
          {/* Exam Date & Daily Study Hours */}
          <section className="bg-white rounded-3xl border border-[#EDE2D6] p-6 space-y-6">
            <div>
              <label
                htmlFor="exam-date-input"
                className="text-sm font-semibold text-[#1C1C1E] flex items-center gap-2 mb-2"
              >
                <CalendarDays className="w-4 h-4 text-[#F97316]" />
                <span>Exam Date</span>
              </label>
              <input
                id="exam-date-input"
                type="date"
                min={addDaysISO(todayISO, 1)}
                value={examDate}
                onChange={(e) => {
                  setExamDate(e.target.value);
                  setSubmitError(null);
                }}
                className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl bg-[#FFF8F0] border border-[#E5D7C8] focus:border-[#F97316] text-sm font-medium text-[#1C1C1E] outline-none transition-colors"
              />
              {liveValidation.valid && (
                <p className="text-xs text-[#6B7280] mt-2 tabular-nums">
                  {liveValidation.daysUntilExam} {liveValidation.daysUntilExam === 1 ? 'day' : 'days'} until exam · {liveValidation.availableDates.length} active study {liveValidation.availableDates.length === 1 ? 'day' : 'days'} (~{liveValidation.availableDates.length * dailyHours} total hrs)
                </p>
              )}
            </div>

            <div className="pt-4 border-t border-[#F2E8DD]">
              <p className="text-sm font-semibold text-[#1C1C1E] flex items-center gap-2 mb-3">
                <Clock className="w-4 h-4 text-[#F97316]" />
                <span>Daily Study Time</span>
              </p>
              <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Daily study time">
                {DAILY_HOUR_OPTIONS.map((opt) => {
                  const selected = dailyHours === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        setDailyHours(opt.value);
                        setSubmitError(null);
                      }}
                      className={`min-h-[60px] p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#FFF3E6] border-[#F97316] text-[#1C1C1E]'
                          : 'bg-[#FFF8F0] border-[#E5D7C8] text-[#1C1C1E] hover:border-[#D6C2AE]'
                      }`}
                    >
                      <p className="text-sm font-bold">{opt.label}</p>
                      <p className="text-xs text-[#6B7280] mt-0.5">{opt.detail}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Optional Unavailable Study Dates */}
          <section className="bg-white rounded-3xl border border-[#EDE2D6] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-base font-bold text-[#1C1C1E]">
                  Unavailable Study Dates
                </h2>
                <p className="text-xs text-[#6B7280] mt-0.5">
                  Optional · Skip days you have other exams, travel, or rest.
                </p>
              </div>
              <button
                type="button"
                onClick={handleSkipSundays}
                className="min-h-[36px] px-3 py-1 rounded-xl bg-[#FFF3E6] hover:bg-[#FED7AA] text-xs font-semibold text-[#9A3412] transition-colors cursor-pointer whitespace-nowrap"
              >
                Skip Sundays
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <input
                type="date"
                min={todayISO}
                max={examDate ? addDaysISO(examDate, -1) : undefined}
                value={dateToAdd}
                onChange={(e) => setDateToAdd(e.target.value)}
                aria-label="Pick an unavailable study date"
                className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFF8F0] border border-[#E5D7C8] focus:border-[#F97316] text-sm text-[#1C1C1E] outline-none"
              />
              <button
                type="button"
                onClick={handleAddUnavailableDate}
                disabled={!dateToAdd}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#1C1C1E] hover:bg-[#323236] disabled:opacity-40 text-white text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                <span>Add</span>
              </button>
            </div>

            {unavailableDates.length > 0 ? (
              <div className="pt-2 divide-y divide-[#F2E8DD] border-t border-[#F2E8DD]">
                {unavailableDates.map((d) => (
                  <div
                    key={d}
                    className="py-2.5 flex items-center justify-between gap-2 text-sm"
                  >
                    <span className="font-medium text-[#1C1C1E]">{formatDisplayDate(d)}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveUnavailableDate(d)}
                      aria-label={`Remove ${formatDisplayDate(d)} from unavailable dates`}
                      className="min-h-[36px] min-w-[36px] rounded-lg text-[#6B7280] hover:text-[#DC2626] flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#6B7280]">No unavailable dates added.</p>
            )}
          </section>
        </div>

        {/* Right: Optional Topic Confidence Levels */}
        <section className="lg:col-span-6 bg-white rounded-3xl border border-[#EDE2D6] p-6">
          <div>
            <h2 className="font-display text-base sm:text-lg font-bold text-[#1C1C1E]">
              Topic Confidence
            </h2>
            <p className="text-xs text-[#6B7280] mt-1 leading-relaxed">
              Optional · Low-confidence topics get extra practice and earlier study slots alongside high-frequency chapters.
            </p>
          </div>

          <div className="mt-5 divide-y divide-[#F2E8DD] border-t border-[#F2E8DD]">
            {topTopics.map((topic) => {
              const current = topicConfidence[topic.id] || 'Medium';
              return (
                <div
                  key={topic.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 pr-2">
                    <p className="text-sm font-semibold text-[#1C1C1E] leading-snug">
                      {topic.name}
                    </p>
                    <p className="text-xs text-[#6B7280] mt-0.5 tabular-nums">
                      {topic.priority} priority · {topic.frequency}× in PYQs
                    </p>
                  </div>

                  <div
                    className="inline-flex items-center p-1 rounded-xl bg-[#F5EAE0] shrink-0 self-start sm:self-center"
                    role="group"
                    aria-label={`Confidence for ${topic.name}`}
                  >
                    {CONFIDENCE_OPTIONS.map((level) => {
                      const active = current === level;
                      return (
                        <button
                          key={level}
                          type="button"
                          onClick={() => handleConfidenceChange(topic.id, level)}
                          className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                            active
                              ? level === 'Low'
                                ? 'bg-[#EA580C] text-white'
                                : level === 'Medium'
                                ? 'bg-white text-[#1C1C1E] shadow-xs'
                                : 'bg-[#1C1C1E] text-white'
                              : 'text-[#6B7280] hover:text-[#1C1C1E]'
                          }`}
                        >
                          {level}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 pt-5 border-t border-[#F2E8DD] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[#6B7280] tabular-nums">
              {liveValidation.valid
                ? `Scheduling across ${liveValidation.availableDates.length} study ${liveValidation.availableDates.length === 1 ? 'day' : 'days'}`
                : 'Fix exam date to generate plan'}
            </p>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!liveValidation.valid}
              className="w-full sm:w-auto min-h-[50px] px-6 py-3 rounded-2xl bg-[#F97316] hover:bg-[#EA580C] active:scale-[0.98] disabled:opacity-50 text-white text-sm sm:text-base font-semibold transition-all cursor-pointer whitespace-nowrap"
            >
              Generate Revision Plan
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
