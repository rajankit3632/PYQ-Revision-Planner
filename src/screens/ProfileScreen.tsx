import { useState } from 'react';
import { Check, Download, RotateCcw, Trash2 } from 'lucide-react';
import { formatDisplayDate, formatDuration } from '../services/planGenerator';
import type {
  RevisionPlan,
  StudentProfile,
  StudyData,
  TopicAnalysisResponse,
} from '../types';

interface ProfileScreenProps {
  profile: StudentProfile;
  studyData: StudyData | null;
  analysis: TopicAnalysisResponse | null;
  plan: RevisionPlan | null;
  onSaveProfile: (profile: StudentProfile) => Promise<void>;
  onReplayOnboarding: () => void;
  onResetAllData: () => Promise<void>;
}

export function ProfileScreen({
  profile,
  studyData,
  analysis,
  plan,
  onSaveProfile,
  onReplayOnboarding,
  onResetAllData,
}: ProfileScreenProps) {
  const [name, setName] = useState(profile.name);
  const [targetExam, setTargetExam] = useState(profile.targetExam);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const allTasks = plan ? plan.days.flatMap((d) => d.tasks) : [];
  const completedCount = allTasks.filter((t) => t.completed).length;

  const handleSave = async () => {
    await onSaveProfile({ name: name.trim(), targetExam: targetExam.trim() });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  const handleExportPlan = () => {
    if (!plan) return;
    const lines: string[] = [
      `PYQ REVISION PLAN — ${plan.subjectName}`,
      `Exam Date: ${formatDisplayDate(plan.settings.examDate)}`,
      `Daily Study Time: ${plan.settings.dailyHours === 4 ? '4+ hours' : `${plan.settings.dailyHours} hours`}`,
      `Completed Tasks: ${completedCount} / ${allTasks.length}`,
      '',
    ];

    for (const day of plan.days) {
      lines.push(
        `Day ${day.dayNumber} — ${formatDisplayDate(day.date)} (${formatDuration(day.totalMinutes)})`
      );
      for (const task of day.tasks) {
        const mark = task.completed ? '[x]' : '[ ]';
        lines.push(
          `  ${mark} [${task.taskType}] ${task.topicNames.join(', ')} (${formatDuration(task.durationMinutes)})`
        );
      }
      lines.push('');
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${plan.subjectName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-revision-plan.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-7 max-w-4xl">
      <div>
        <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#1C1C1E]">
          Profile
        </h1>
        <p className="text-sm sm:text-base text-[#6B7280] mt-1">
          Personalize your study workspace and manage locally saved data.
        </p>
      </div>

      {/* Study Summary Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-[#EDE2D6] p-4 sm:p-5">
          <p className="text-xs text-[#6B7280]">PYQs Saved</p>
          <p className="font-mono text-2xl font-semibold text-[#1C1C1E] tabular-nums mt-1.5">
            {studyData?.pyqs.filter((p) => p.content.trim()).length ?? 0}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#EDE2D6] p-4 sm:p-5">
          <p className="text-xs text-[#6B7280]">Topics Ranked</p>
          <p className="font-mono text-2xl font-semibold text-[#F97316] tabular-nums mt-1.5">
            {analysis?.topics.length ?? 0}
          </p>
        </div>
        <div className="bg-white rounded-2xl border border-[#EDE2D6] p-4 sm:p-5">
          <p className="text-xs text-[#6B7280]">Tasks Done</p>
          <p className="font-mono text-2xl font-semibold text-[#1C1C1E] tabular-nums mt-1.5">
            {completedCount}/{allTasks.length}
          </p>
        </div>
      </div>

      {/* Student Details Form */}
      <section className="bg-white rounded-3xl border border-[#EDE2D6] p-6 space-y-5">
        <div>
          <h2 className="font-display text-lg font-bold text-[#1C1C1E]">
            Student Details
          </h2>
          <p className="text-xs text-[#6B7280] mt-0.5">
            Stored strictly on your device for your personalized greeting and exports.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="student-name"
              className="block text-sm font-semibold text-[#1C1C1E] mb-1.5"
            >
              Your Name
            </label>
            <input
              id="student-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Ananya"
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#E5D7C8] focus:border-[#F97316] text-sm text-[#1C1C1E] placeholder:text-[#9CA3AF] outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="target-exam"
              className="block text-sm font-semibold text-[#1C1C1E] mb-1.5"
            >
              Target Exam or Semester
            </label>
            <input
              id="target-exam"
              type="text"
              value={targetExam}
              onChange={(e) => setTargetExam(e.target.value)}
              placeholder="e.g., Semester 5 Finals"
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#E5D7C8] focus:border-[#F97316] text-sm text-[#1C1C1E] placeholder:text-[#9CA3AF] outline-none"
            />
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleSave}
            className="min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            Save Details
          </button>
          {savedNotice && (
            <span className="text-sm font-medium text-[#1C1C1E] inline-flex items-center gap-1.5">
              <Check className="w-4 h-4 text-[#F97316]" />
              Saved locally
            </span>
          )}
        </div>
      </section>

      {/* Workspace Data & Actions */}
      <section className="bg-white rounded-3xl border border-[#EDE2D6] p-6 divide-y divide-[#F2E8DD]">
        <div className="pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[#1C1C1E]">
              Export Revision Plan
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Download your day-by-day checklist as a plain text study sheet.
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportPlan}
            disabled={!plan}
            className="self-start sm:self-auto min-h-[44px] px-4 py-2 rounded-xl bg-[#FFF8F0] border border-[#EDE2D6] hover:border-[#1C1C1E] disabled:opacity-40 text-sm font-semibold text-[#1C1C1E] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4 text-[#F97316]" />
            <span>Export Plan</span>
          </button>
        </div>

        <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[#1C1C1E]">
              Welcome Walkthrough
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              View the introductory screen again without clearing your saved data.
            </p>
          </div>
          <button
            type="button"
            onClick={onReplayOnboarding}
            className="self-start sm:self-auto min-h-[44px] px-4 py-2 rounded-xl bg-[#FFF8F0] border border-[#EDE2D6] hover:border-[#1C1C1E] text-sm font-semibold text-[#1C1C1E] inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 text-[#6B7280]" />
            <span>Show Welcome</span>
          </button>
        </div>

        <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-bold text-[#1C1C1E]">
              Clear Local Study Data
            </h2>
            <p className="text-xs text-[#6B7280] mt-0.5">
              Removes saved syllabus, PYQs, topic rankings, and revision progress from this device.
            </p>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="self-start sm:self-auto min-h-[44px] px-4 py-2 rounded-xl border border-[#FCA5A5] text-[#DC2626] hover:bg-[#FEF2F2] text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-4 h-4" />
              <span>Reset All Data</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  await onResetAllData();
                  setConfirmReset(false);
                  setName('');
                  setTargetExam('');
                }}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#DC2626] hover:bg-[#B91C1C] text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl text-sm font-semibold text-[#6B7280] hover:text-[#1C1C1E] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
