import { ArrowRight } from 'lucide-react';
import { EditorialImage } from '../components/EditorialImage';

interface OnboardingScreenProps {
  onGetStarted: () => void;
  onTrySample: () => void;
}

const STEPS = [
  {
    number: '01',
    title: 'Paste your syllabus & past papers',
    detail: 'Add 2–3 PYQs alongside your course units so nothing gets missed.',
  },
  {
    number: '02',
    title: 'Spot the most repeated topics',
    detail: 'See which chapters appear year after year, ranked by priority.',
  },
  {
    number: '03',
    title: 'Follow a realistic daily plan',
    detail: 'Schedule high-frequency and weak topics right up to your exam date.',
  },
];

export function OnboardingScreen({ onGetStarted, onTrySample }: OnboardingScreenProps) {
  return (
    <div className="min-h-dvh bg-[#FFF8F0] text-[#1C1C1E] flex flex-col justify-center px-4 sm:px-6 py-10">
      <div className="w-full max-w-5xl mx-auto">
        <div className="mb-8">
          <span className="font-display text-base font-bold tracking-tight text-[#1C1C1E]">
            PYQ Revision Planner
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left column: Value proposition & single dominant CTA */}
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div>
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-[#1C1C1E] leading-[1.12]">
                Revise what exams actually repeat.
              </h1>
              <p className="mt-4 text-base sm:text-lg text-[#6B7280] leading-relaxed max-w-lg">
                Turn past year question papers and your syllabus into a clear topic priority list and a day-by-day countdown plan.
              </p>

              <div className="mt-8 divide-y divide-[#EDE2D6] border-t border-b border-[#EDE2D6]">
                {STEPS.map((step) => (
                  <div key={step.number} className="py-4 flex items-start gap-4">
                    <span className="font-mono text-sm font-semibold text-[#F97316] tabular-nums pt-0.5">
                      {step.number}
                    </span>
                    <div>
                      <h2 className="font-display text-base font-semibold text-[#1C1C1E]">
                        {step.title}
                      </h2>
                      <p className="text-sm text-[#6B7280] mt-0.5 leading-relaxed">
                        {step.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-4">
              <button
                type="button"
                onClick={onGetStarted}
                className="w-full sm:w-auto min-h-[52px] px-7 py-3 rounded-2xl bg-[#F97316] hover:bg-[#EA580C] active:scale-[0.98] text-white font-semibold text-base flex items-center justify-center gap-2 transition-all cursor-pointer whitespace-nowrap"
              >
                <span>Get Started</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onTrySample}
                className="w-full sm:w-auto min-h-[48px] px-4 py-2 text-sm font-semibold text-[#1C1C1E] hover:text-[#F97316] transition-colors cursor-pointer whitespace-nowrap"
              >
                Explore with sample exam
              </button>
            </div>
          </div>

          {/* Right column: Full-bleed editorial illustration */}
          <div className="lg:col-span-6 flex">
            <div className="w-full rounded-3xl overflow-hidden border border-[#EDE2D6] bg-white flex flex-col">
              <EditorialImage
                src="/src/assets/images/onboarding_study_desk_1797163856736.jpg"
                alt="Minimalist student study desk with open notebook, past exam papers, orange highlighter, and wall calendar"
                fallbackTitle="Structured exam revision desk"
                className="w-full h-64 sm:h-80 lg:h-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
