import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Plus,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import type {
  StudyData,
  TopicAnalysisResponse,
  TopicPriority,
  TopicResult,
} from '../types';

interface TopicsScreenProps {
  studyData: StudyData | null;
  analysis: TopicAnalysisResponse | null;
  isLoading: boolean;
  error: string | null;
  onRetryAnalysis: () => void;
  onAddPapers: () => void;
  onCreatePlan: () => void;
}

type FilterOption = 'All' | TopicPriority;

const PRIORITY_STYLES: Record<
  TopicPriority,
  { badge: string; bar: string; label: string }
> = {
  High: {
    badge: 'bg-[#EA580C] text-white',
    bar: 'bg-[#F97316]',
    label: 'High',
  },
  Medium: {
    badge: 'bg-[#FED7AA] text-[#9A3412]',
    bar: 'bg-[#FDBA74]',
    label: 'Medium',
  },
  Low: {
    badge: 'bg-[#F3F4F6] text-[#4B5563]',
    bar: 'bg-[#D1D5DB]',
    label: 'Low',
  },
};

export function TopicsScreen({
  studyData,
  analysis,
  isLoading,
  error,
  onRetryAnalysis,
  onAddPapers,
  onCreatePlan,
}: TopicsScreenProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<FilterOption>('All');
  const [expandedTopicId, setExpandedTopicId] = useState<string | null>(null);

  const hasPapers = Boolean(
    studyData && studyData.syllabus.trim() && studyData.pyqs.filter((p) => p.content.trim()).length >= 2
  );

  const topTenTopics = useMemo(() => {
    if (!analysis) return [];
    return analysis.topics.slice(0, 10);
  }, [analysis]);

  const filteredTopics = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return topTenTopics.filter((topic) => {
      if (priorityFilter !== 'All' && topic.priority !== priorityFilter) {
        return false;
      }
      if (!query) return true;
      return (
        topic.name.toLowerCase().includes(query) ||
        topic.module.toLowerCase().includes(query) ||
        topic.years.some((y) => y.toLowerCase().includes(query))
      );
    });
  }, [topTenTopics, searchQuery, priorityFilter]);

  const maxFrequency = useMemo(() => {
    return topTenTopics.reduce((max, t) => Math.max(max, t.frequency), 1);
  }, [topTenTopics]);

  const counts = useMemo(() => {
    return {
      All: topTenTopics.length,
      High: topTenTopics.filter((t) => t.priority === 'High').length,
      Medium: topTenTopics.filter((t) => t.priority === 'Medium').length,
      Low: topTenTopics.filter((t) => t.priority === 'Low').length,
    };
  }, [topTenTopics]);

  // Empty state: no syllabus/PYQs added yet
  if (!hasPapers && !isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#1C1C1E]">
            Top Repeated Topics
          </h1>
          <p className="text-sm sm:text-base text-[#6B7280] mt-1">
            Add your syllabus and past papers to uncover which topics repeat most often.
          </p>
        </div>

        <section className="bg-white rounded-3xl border border-[#EDE2D6] p-8 sm:p-12 text-center max-w-2xl">
          <div className="w-12 h-12 rounded-2xl bg-[#FED7AA]/60 text-[#EA580C] flex items-center justify-center mx-auto">
            <BarChart3 className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#1C1C1E] mt-4">
            No papers to analyze yet
          </h2>
          <p className="text-sm text-[#6B7280] mt-2 max-w-md mx-auto leading-relaxed">
            Paste your syllabus and at least two past year question papers first. Topic Finder will rank the top 10 topics automatically.
          </p>
          <button
            type="button"
            onClick={onAddPapers}
            className="mt-6 min-h-[48px] px-6 py-3 rounded-2xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Syllabus &amp; PYQs</span>
          </button>
        </section>
      </div>
    );
  }

  // Loading state
  if (isLoading) {
    return (
      <div className="space-y-6" aria-busy="true" aria-live="polite">
        <div>
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#1C1C1E]">
            Top Repeated Topics
          </h1>
          <p className="text-sm text-[#6B7280] mt-1">
            Scanning syllabus units against your past year question papers…
          </p>
        </div>

        <div className="bg-white rounded-3xl border border-[#EDE2D6] p-6 space-y-4">
          {[85, 72, 60, 48, 36].map((pct, idx) => (
            <div key={idx} className="space-y-2 animate-pulse">
              <div className="h-3.5 w-48 bg-[#F2E8DD] rounded" />
              <div className="h-3 rounded-full bg-[#FDF1E4] overflow-hidden">
                <div className="h-full bg-[#FED7AA] rounded-full" style={{ width: `${pct}%` }} />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Error state
  if (error) {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#1C1C1E]">
          Top Repeated Topics
        </h1>
        <section
          role="alert"
          className="bg-white rounded-3xl border border-[#FDBA74] p-6 sm:p-8 max-w-2xl"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-6 h-6 text-[#EA580C] shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-lg font-bold text-[#1C1C1E]">
                Could not analyze papers
              </h2>
              <p className="text-sm text-[#6B7280] mt-1 leading-relaxed">{error}</p>
              <div className="mt-5 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={onRetryAnalysis}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Try Again</span>
                </button>
                <button
                  type="button"
                  onClick={onAddPapers}
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white border border-[#EDE2D6] hover:border-[#1C1C1E] text-[#1C1C1E] text-sm font-semibold cursor-pointer whitespace-nowrap"
                >
                  Edit Syllabus &amp; PYQs
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* Header & primary action */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[#6B7280]">
            {studyData?.subjectName || 'Your Subject'} · {analysis?.totalPapers ?? 0} papers · {analysis?.totalUnits ?? 0} units analyzed
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-[#1C1C1E] mt-1">
            Top Repeated Topics
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onRetryAnalysis}
            aria-label="Re-analyze syllabus and PYQs"
            className="min-h-[46px] min-w-[46px] px-3.5 rounded-2xl bg-white border border-[#EDE2D6] hover:border-[#1C1C1E] text-[#1C1C1E] flex items-center justify-center transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onCreatePlan}
            className="flex-1 sm:flex-initial min-h-[46px] px-5 py-2.5 rounded-2xl bg-[#F97316] hover:bg-[#EA580C] active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
          >
            <span>Create My Revision Plan</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Frequency Bar Chart Card */}
      {topTenTopics.length > 0 && (
        <section
          aria-label="Topic Frequency Distribution"
          className="bg-white rounded-3xl border border-[#EDE2D6] p-5 sm:p-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-[#1C1C1E]">
                Frequency Overview
              </h2>
              <p className="text-xs text-[#6B7280] mt-0.5">
                How often top syllabus topics appeared across your uploaded PYQs
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#6B7280]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#F97316]" aria-hidden="true" />
                High
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#FDBA74]" aria-hidden="true" />
                Medium
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-[#D1D5DB]" aria-hidden="true" />
                Low
              </span>
            </div>
          </div>

          <div className="space-y-3.5">
            {topTenTopics.slice(0, 6).map((topic) => {
              const widthPct = Math.max(8, Math.round((topic.frequency / maxFrequency) * 100));
              const style = PRIORITY_STYLES[topic.priority];
              return (
                <div key={`chart-${topic.id}`} className="grid grid-cols-12 items-center gap-3">
                  <div className="col-span-5 sm:col-span-4 min-w-0">
                    <p className="text-xs sm:text-sm font-medium text-[#1C1C1E] truncate" title={topic.name}>
                      {topic.name}
                    </p>
                  </div>
                  <div className="col-span-5 sm:col-span-6">
                    <div className="h-3 rounded-full bg-[#FFF3E6] overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${style.bar}`}
                        style={{ width: `${topic.frequency === 0 ? 4 : widthPct}%` }}
                      />
                    </div>
                  </div>
                  <div className="col-span-2 text-right">
                    <span className="font-mono text-xs sm:text-sm font-semibold text-[#1C1C1E] tabular-nums">
                      {topic.frequency}×
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search & Priority Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search topics, units, or years…"
            aria-label="Search repeated topics"
            className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-2xl bg-white border border-[#EDE2D6] focus:border-[#F97316] text-sm text-[#1C1C1E] placeholder:text-[#9CA3AF] outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] flex items-center justify-center text-[#6B7280] hover:text-[#1C1C1E] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Interactive filter segmented control */}
        <div
          className="inline-flex items-center p-1 rounded-2xl bg-[#F5EAE0] overflow-x-auto"
          role="group"
          aria-label="Filter topics by priority"
        >
          {(['All', 'High', 'Medium', 'Low'] as FilterOption[]).map((option) => {
            const active = priorityFilter === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => setPriorityFilter(option)}
                className={`min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 transition-all cursor-pointer tabular-nums ${
                  active
                    ? 'bg-white text-[#1C1C1E] shadow-xs'
                    : 'text-[#6B7280] hover:text-[#1C1C1E]'
                }`}
              >
                {option} ({counts[option]})
              </button>
            );
          })}
        </div>
      </div>

      {/* Top 10 Topic Cards */}
      {filteredTopics.length === 0 ? (
        <div className="bg-white rounded-3xl border border-[#EDE2D6] p-8 text-center">
          <p className="text-sm font-semibold text-[#1C1C1E]">
            No topics match your current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setPriorityFilter('All');
            }}
            className="mt-3 min-h-[44px] px-4 py-2 text-sm font-semibold text-[#F97316] hover:text-[#EA580C] cursor-pointer"
          >
            Reset search &amp; filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTopics.map((topic: TopicResult) => {
            const rank = topTenTopics.findIndex((t) => t.id === topic.id) + 1;
            const style = PRIORITY_STYLES[topic.priority];
            const isExpanded = expandedTopicId === topic.id;
            const barWidth = Math.max(6, Math.round((topic.frequency / maxFrequency) * 100));

            return (
              <article
                key={topic.id}
                className="bg-white rounded-3xl border border-[#EDE2D6] p-5 flex flex-col justify-between transition-colors hover:border-[#E2CBB5]"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-[#6B7280] truncate">
                        #{rank} · {topic.module}
                      </p>
                      <h3 className="font-display text-base font-bold text-[#1C1C1E] mt-1 leading-snug">
                        {topic.name}
                      </h3>
                    </div>

                    <div className="flex flex-col items-end shrink-0 gap-1.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-xs font-semibold whitespace-nowrap ${style.badge}`}
                      >
                        {style.label}
                      </span>
                      <span className="font-mono text-sm font-semibold text-[#1C1C1E] tabular-nums">
                        {topic.frequency} {topic.frequency === 1 ? 'hit' : 'hits'}
                      </span>
                    </div>
                  </div>

                  {/* Mini frequency bar & unboxed PYQ years */}
                  <div className="mt-4 space-y-2">
                    <div className="h-1.5 rounded-full bg-[#FFF3E6] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${style.bar}`}
                        style={{ width: `${topic.frequency === 0 ? 4 : barWidth}%` }}
                      />
                    </div>
                    <p className="text-xs text-[#6B7280]">
                      {topic.years.length > 0
                        ? `Appeared in ${topic.years.join(', ')}`
                        : 'Not yet seen in uploaded PYQs'}
                    </p>
                  </div>
                </div>

                {/* Expandable PYQ Evidence Snippets */}
                {topic.snippets.length > 0 && (
                  <div className="mt-4 pt-3 border-t border-[#F2E8DD]">
                    <button
                      type="button"
                      onClick={() => setExpandedTopicId(isExpanded ? null : topic.id)}
                      className="w-full min-h-[36px] flex items-center justify-between text-xs font-semibold text-[#6B7280] hover:text-[#1C1C1E] transition-colors cursor-pointer"
                    >
                      <span>
                        {isExpanded ? 'Hide matching questions' : `View ${topic.snippets.length} matching PYQ ${topic.snippets.length === 1 ? 'question' : 'questions'}`}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </button>

                    {isExpanded && (
                      <div className="mt-3 space-y-2.5">
                        {topic.snippets.map((snippet, sIdx) => (
                          <div key={sIdx} className="text-xs leading-relaxed">
                            <p className="font-semibold text-[#1C1C1E]">{snippet.paperTitle}</p>
                            <p className="text-[#6B7280] mt-0.5">{snippet.excerpt}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Bottom CTA Card for mobile thumb convenience */}
      <section className="bg-[#1C1C1E] text-white rounded-3xl p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-wide">
            Ready to schedule these topics?
          </h2>
          <p className="text-sm text-[#D1D5DB] mt-1">
            Set your exam date and daily study time to build a prioritized revision plan.
          </p>
        </div>
        <button
          type="button"
          onClick={onCreatePlan}
          className="w-full sm:w-auto min-h-[48px] px-6 py-3 rounded-2xl bg-[#F97316] hover:bg-[#EA580C] active:scale-[0.98] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Create My Revision Plan</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>
    </div>
  );
}
