import { useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { getSampleStudyData } from '../services/sampleData';
import type { PYQPaper, StudyData } from '../types';

interface AddPapersScreenProps {
  initialData: StudyData | null;
  onSaveAndContinue: (data: StudyData) => Promise<void>;
  onCancel: () => void;
}

function createEmptyPaper(index: number): PYQPaper {
  return {
    id: `pyq-${Date.now()}-${index}-${Math.random().toString(36).slice(2, 6)}`,
    title: '',
    content: '',
  };
}

export function AddPapersScreen({
  initialData,
  onSaveAndContinue,
  onCancel,
}: AddPapersScreenProps) {
  const [subjectName, setSubjectName] = useState(initialData?.subjectName ?? '');
  const [syllabus, setSyllabus] = useState(initialData?.syllabus ?? '');
  const [pyqs, setPyqs] = useState<PYQPaper[]>(() => {
    if (initialData && initialData.pyqs.length >= 2) {
      return initialData.pyqs.map((p) => ({ ...p }));
    }
    return [createEmptyPaper(1), createEmptyPaper(2)];
  });
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const filledPyqCount = pyqs.filter((p) => p.content.trim().length > 0).length;

  const handleUseSampleData = () => {
    const sample = getSampleStudyData();
    setSubjectName(sample.subjectName);
    setSyllabus(sample.syllabus);
    setPyqs(sample.pyqs);
    setError(null);
  };

  const handleAddPyq = () => {
    setPyqs((prev) => [...prev, createEmptyPaper(prev.length + 1)]);
  };

  const handleUpdatePyq = (id: string, field: 'title' | 'content', value: string) => {
    setPyqs((prev) => prev.map((p) => (p.id === id ? { ...p, [field]: value } : p)));
    if (error) setError(null);
  };

  const handleDeletePyq = (id: string) => {
    if (pyqs.length <= 1) return;
    setPyqs((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSubmit = async () => {
    const trimmedSyllabus = syllabus.trim();
    if (!trimmedSyllabus) {
      setError('Please enter your syllabus before continuing.');
      return;
    }

    const filledPapers = pyqs
      .map((p, idx) => ({
        ...p,
        title: p.title.trim() || `PYQ Paper ${idx + 1}`,
        content: p.content.trim(),
      }))
      .filter((p) => p.content.length > 0);

    if (filledPapers.length < 2) {
      setError('Please fill in at least 2 past year question papers so repeated topics can be compared.');
      return;
    }

    setError(null);
    setSaving(true);
    try {
      await onSaveAndContinue({
        subjectName: subjectName.trim() || 'My Exam Subject',
        syllabus: trimmedSyllabus,
        pyqs: filledPapers,
        updatedAt: new Date().toISOString(),
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Screen Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
              Add Syllabus &amp; PYQs
            </h1>
            <p className="text-sm text-[#6B7280] mt-0.5">
              Enter your syllabus and at least 2 past papers to detect high-frequency topics.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleUseSampleData}
          className="self-start sm:self-auto min-h-[44px] px-4 py-2 rounded-xl bg-[#FED7AA]/70 hover:bg-[#FED7AA] text-[#9A3412] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
        >
          <Sparkles className="w-4 h-4" />
          <span>Use Sample Data</span>
        </button>
      </div>

      {/* Inline Validation Alert */}
      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FFF1EE] border border-[#FDBA74] px-4 py-3.5 flex items-start gap-3 text-sm text-[#9A3412]"
        >
          <AlertCircle className="w-5 h-5 text-[#EA580C] shrink-0 mt-0.5" />
          <p className="font-medium">{error}</p>
        </div>
      )}

      {/* Main 2-column responsive workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Subject & Syllabus Card */}
        <section className="lg:col-span-5 bg-white rounded-3xl border border-[#EDE2D6] p-6 space-y-5">
          <div>
            <label
              htmlFor="subject-name"
              className="block text-sm font-semibold text-[#1C1C1E] mb-2"
            >
              Subject or Exam Title
            </label>
            <input
              id="subject-name"
              type="text"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              placeholder="e.g., Operating Systems (CS-304)"
              className="w-full min-h-[46px] px-3.5 py-2.5 rounded-xl bg-[#FFF8F0] border border-[#E5D7C8] focus:border-[#F97316] text-sm text-[#1C1C1E] placeholder:text-[#9CA3AF] outline-none transition-colors"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="syllabus-input"
                className="text-sm font-semibold text-[#1C1C1E] flex items-center gap-2"
              >
                <BookOpen className="w-4 h-4 text-[#F97316]" />
                <span>Course Syllabus</span>
              </label>
              <span className="text-xs text-[#6B7280] tabular-nums">
                {syllabus.trim() ? `${syllabus.trim().split(/\r?\n/).filter(Boolean).length} lines` : 'Required'}
              </span>
            </div>
            <textarea
              id="syllabus-input"
              rows={14}
              value={syllabus}
              onChange={(e) => {
                setSyllabus(e.target.value);
                if (error) setError(null);
              }}
              placeholder={`Unit 1: Process Management\n- Process states and PCB\n- CPU Scheduling algorithms (FCFS, SJF, Round Robin)\n\nUnit 2: Deadlocks & Synchronization\n- Semaphores and Producer-Consumer\n- Banker's Algorithm`}
              className="w-full p-4 rounded-2xl bg-[#FFF8F0] border border-[#E5D7C8] focus:border-[#F97316] text-sm text-[#1C1C1E] placeholder:text-[#9CA3AF] leading-relaxed outline-none resize-y transition-colors"
            />
            <p className="text-xs text-[#6B7280] mt-2 leading-relaxed">
              Tip: Group chapters under headings like &ldquo;Unit 1:&rdquo; or &ldquo;Module 2:&rdquo; with one topic per line for the clearest module breakdown.
            </p>
          </div>
        </section>

        {/* Right: PYQ Cards List */}
        <section className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-[#1C1C1E]">
                Past Year Question Papers
              </h2>
              <p className="text-xs text-[#6B7280] mt-0.5 tabular-nums">
                {filledPyqCount} of {pyqs.length} filled · Minimum 2 required
              </p>
            </div>

            <button
              type="button"
              onClick={handleAddPyq}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-[#EDE2D6] hover:border-[#F97316] text-sm font-semibold text-[#1C1C1E] inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-4 h-4 text-[#F97316]" />
              <span>Add Another PYQ</span>
            </button>
          </div>

          <div className="space-y-4">
            {pyqs.map((paper, index) => (
              <div
                key={paper.id}
                className="bg-white rounded-3xl border border-[#EDE2D6] p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex-1">
                    <label
                      htmlFor={`pyq-title-${paper.id}`}
                      className="block text-xs font-medium text-[#6B7280] mb-1.5"
                    >
                      Paper {index + 1} · Year or Title
                    </label>
                    <input
                      id={`pyq-title-${paper.id}`}
                      type="text"
                      value={paper.title}
                      onChange={(e) => handleUpdatePyq(paper.id, 'title', e.target.value)}
                      placeholder={`e.g., ${2023 + index} End-Sem Paper`}
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFF8F0] border border-[#E5D7C8] focus:border-[#F97316] text-sm font-medium text-[#1C1C1E] placeholder:text-[#9CA3AF] outline-none transition-colors"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => handleDeletePyq(paper.id)}
                    disabled={pyqs.length <= 1}
                    aria-label={`Delete paper ${index + 1}`}
                    className={`mt-5 min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center transition-colors shrink-0 ${
                      pyqs.length <= 1
                        ? 'border-[#F2E8DD] text-[#D1D5DB] cursor-not-allowed'
                        : 'border-[#EDE2D6] text-[#6B7280] hover:text-[#DC2626] hover:border-[#FCA5A5] hover:bg-[#FEF2F2] cursor-pointer'
                    }`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div>
                  <label
                    htmlFor={`pyq-content-${paper.id}`}
                    className="block text-xs font-medium text-[#6B7280] mb-1.5"
                  >
                    Question Paper Text
                  </label>
                  <textarea
                    id={`pyq-content-${paper.id}`}
                    rows={6}
                    value={paper.content}
                    onChange={(e) => handleUpdatePyq(paper.id, 'content', e.target.value)}
                    placeholder="Paste questions from this past year paper..."
                    className="w-full p-3.5 rounded-2xl bg-[#FFF8F0] border border-[#E5D7C8] focus:border-[#F97316] text-sm text-[#1C1C1E] placeholder:text-[#9CA3AF] leading-relaxed outline-none resize-y transition-colors"
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Primary Save & Continue Action */}
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <button
              type="button"
              onClick={handleAddPyq}
              className="sm:hidden min-h-[46px] w-full px-4 py-2.5 rounded-2xl bg-white border border-[#EDE2D6] text-sm font-semibold text-[#1C1C1E] flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#F97316]" />
              <span>Add Another PYQ</span>
            </button>

            <p className="text-xs text-[#6B7280]">
              Saved locally on your device. No account required.
            </p>

            <button
              type="button"
              onClick={handleSubmit}
              disabled={saving}
              className="w-full sm:w-auto min-h-[52px] px-7 py-3 rounded-2xl bg-[#F97316] hover:bg-[#EA580C] active:scale-[0.98] disabled:opacity-60 text-white font-semibold text-base flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
            >
              <span>{saving ? 'Analyzing Papers…' : 'Save & Continue'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
