import type {
  StudyData,
  TopicAnalysisResponse,
  TopicAnalysisService,
  TopicMatchSnippet,
  TopicPriority,
  TopicResult,
} from '../types';

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'of', 'in', 'on', 'to', 'for', 'with', 'by',
  'from', 'at', 'as', 'is', 'are', 'be', 'its', 'into', 'using', 'based',
  'introduction', 'overview', 'basics', 'basic', 'concepts', 'concept',
  'types', 'methods', 'method', 'techniques', 'technique', 'study', 'analysis',
  'properties', 'applications', 'application', 'problems', 'problem', 'their',
  'system', 'systems', 'model', 'models', 'level', 'levels', 'management',
  'handling', 'structure', 'design', 'working', 'principles', 'vs', 'versus',
  'unit', 'module', 'chapter', 'section', 'part', 'topic', 'topics',
]);

interface ParsedSyllabusTopic {
  name: string;
  module: string;
  phrases: string[];
  keywords: string[];
}

function cleanText(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

function normalizeToken(token: string): string {
  const lower = token.toLowerCase().replace(/[^a-z0-9-]/g, '');
  if (lower.length > 4 && lower.endsWith('ies')) {
    return `${lower.slice(0, -3)}y`;
  }
  if (lower.length > 4 && lower.endsWith('es') && !lower.endsWith('ses')) {
    return lower.slice(0, -2);
  }
  if (lower.length > 3 && lower.endsWith('s') && !lower.endsWith('ss')) {
    return lower.slice(0, -1);
  }
  return lower;
}

function isUnitHeader(line: string): boolean {
  return /^(unit|module|chapter|section|part)\s*[0-9ivx]+[\s:.\-–—]/i.test(line)
    || /^[0-9]+\.\s+[A-Z][A-Za-z0-9\s,&/-]{3,60}:?$/.test(line);
}

function extractModuleLabel(line: string): string {
  const cleaned = line.replace(/^[\-•*]\s*/, '').replace(/:$/, '').trim();
  if (cleaned.length <= 44) return cleaned;
  const colonIdx = cleaned.indexOf(':');
  if (colonIdx > 0 && colonIdx <= 20) {
    return cleaned.slice(0, colonIdx).trim();
  }
  return `${cleaned.slice(0, 41).trim()}…`;
}

function extractPhrasesAndKeywords(topicName: string): { phrases: string[]; keywords: string[] } {
  const phrases: string[] = [];
  const lowerFull = topicName.toLowerCase();

  // Extract parenthetical acronyms or terms like (PCB), (TLB), (FCFS, SJF, Round Robin)
  const parenMatches = topicName.match(/\(([^)]+)\)/g) || [];
  for (const raw of parenMatches) {
    const inner = raw.slice(1, -1);
    const items = inner.split(/[,;/]/).map((s) => cleanText(s).toLowerCase()).filter(Boolean);
    for (const item of items) {
      if (item.length >= 2) {
        phrases.push(item);
      }
    }
  }

  // Main text without parentheticals split on "and" or commas
  const withoutParens = lowerFull.replace(/\([^)]*\)/g, ' ');
  const subSegments = withoutParens
    .split(/\band\b|,|;|\/|&/i)
    .map((s) => cleanText(s))
    .filter((s) => s.length >= 3);

  for (const seg of subSegments) {
    const words = seg.split(/\s+/).filter((w) => w.length > 1);
    if (words.length >= 2 && words.length <= 4) {
      phrases.push(seg);
    } else if (words.length > 4) {
      // Capture meaningful 2-word and 3-word windows
      const filtered = words.filter((w) => !STOP_WORDS.has(w));
      if (filtered.length >= 2) {
        phrases.push(filtered.slice(0, 2).join(' '));
        if (filtered.length >= 3) {
          phrases.push(filtered.slice(-2).join(' '));
        }
      }
    }
  }

  // Individual meaningful keywords
  const rawTokens = lowerFull
    .replace(/[(),.;:/&]/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter(Boolean);

  const keywords = Array.from(
    new Set(
      rawTokens
        .map((t) => t.replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ''))
        .filter((t) => t.length >= 3 && !STOP_WORDS.has(t))
        .map((t) => normalizeToken(t))
        .filter((t) => t.length >= 3 && !STOP_WORDS.has(t))
    )
  );

  const uniquePhrases = Array.from(new Set(phrases.filter((p) => p.length >= 3)));
  return { phrases: uniquePhrases, keywords };
}

function parseSyllabusIntoTopics(syllabus: string): {
  parsed: ParsedSyllabusTopic[];
  unitCount: number;
} {
  const lines = syllabus
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let currentModule = 'General Syllabus';
  const modulesSeen = new Set<string>();
  const parsed: ParsedSyllabusTopic[] = [];
  const seenNames = new Set<string>();

  for (const line of lines) {
    if (isUnitHeader(line)) {
      currentModule = extractModuleLabel(line);
      modulesSeen.add(currentModule);
      continue;
    }

    // Remove bullet prefixes like "-", "•", "*", "1)", "a."
    const stripped = line
      .replace(/^([-•*▪◦]|(\d+|[a-zA-Z])[.)])\s+/, '')
      .trim();

    if (!stripped || stripped.length < 3) continue;

    // If a single long line lists multiple semicolon/comma-separated topics without parentheses
    const hasManyCommas = (stripped.match(/,/g) || []).length >= 3 && !stripped.includes('(');
    const candidates = hasManyCommas
      ? stripped.split(/[,;]/).map((s) => cleanText(s)).filter((s) => s.length >= 4)
      : [cleanText(stripped)];

    for (const candidate of candidates) {
      const key = candidate.toLowerCase();
      if (seenNames.has(key)) continue;
      seenNames.add(key);

      const { phrases, keywords } = extractPhrasesAndKeywords(candidate);
      if (phrases.length === 0 && keywords.length === 0) continue;

      parsed.push({
        name: candidate,
        module: currentModule,
        phrases,
        keywords,
      });
    }
  }

  return {
    parsed,
    unitCount: Math.max(modulesSeen.size, parsed.length > 0 ? 1 : 0),
  };
}

function extractYearOrLabel(paperTitle: string, index: number): string {
  const yearMatch = paperTitle.match(/\b(19|20)\d{2}\b/);
  if (yearMatch) return yearMatch[0];
  const trimmed = paperTitle.trim();
  return trimmed || `Paper ${index + 1}`;
}

function countOccurrences(haystack: string, needle: string): number {
  if (!needle || needle.length < 2) return 0;
  const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const regex = new RegExp(`\\b${escaped}[a-z0-9-]{0,3}\\b`, 'gi');
  const matches = haystack.match(regex);
  return matches ? matches.length : 0;
}

function findMatchingExcerpt(paperContent: string, terms: string[]): string | null {
  const sentences = paperContent
    .split(/\r?\n|(?<=[.?!])\s+/)
    .map((s) => cleanText(s))
    .filter((s) => s.length >= 12);

  for (const sentence of sentences) {
    const lower = sentence.toLowerCase();
    for (const term of terms) {
      if (term.length >= 3 && lower.includes(term.toLowerCase())) {
        return sentence.length > 140 ? `${sentence.slice(0, 137)}…` : sentence;
      }
    }
  }
  return null;
}

function computePriority(
  frequency: number,
  paperCoverage: number,
  totalPapers: number,
  maxFrequency: number
): TopicPriority {
  if (frequency === 0) return 'Low';
  const relativeRatio = maxFrequency > 0 ? frequency / maxFrequency : 0;
  const coverageRatio = totalPapers > 0 ? paperCoverage / totalPapers : 0;

  if ((coverageRatio >= 0.66 && frequency >= 3) || relativeRatio >= 0.62) {
    return 'High';
  }
  if (coverageRatio >= 0.5 || frequency >= 2 || relativeRatio >= 0.3) {
    return 'Medium';
  }
  return 'Low';
}

/**
 * Reliable local heuristic analyzer structured behind the TopicAnalysisService
 * interface so a secure remote AI backend can drop in later without UI changes.
 */
export class LocalTopicAnalysisService implements TopicAnalysisService {
  async analyze(studyData: StudyData): Promise<TopicAnalysisResponse> {
    if (!studyData.syllabus.trim()) {
      throw new Error('Syllabus text is empty. Please add your syllabus first.');
    }

    const validPapers = studyData.pyqs.filter((p) => p.content.trim().length > 0);
    if (validPapers.length === 0) {
      throw new Error('No question paper text found. Please add at least two PYQs.');
    }

    // Subtle simulated analysis delay so students experience crisp processing feedback
    await new Promise((resolve) => window.setTimeout(resolve, 420));

    const { parsed, unitCount } = parseSyllabusIntoTopics(studyData.syllabus);
    if (parsed.length === 0) {
      throw new Error(
        'Could not extract topics from your syllabus. Try listing each topic on a new line or with bullet points.'
      );
    }

    const rawScored = parsed.map((topic, idx) => {
      let totalFrequency = 0;
      const yearsMatched = new Set<string>();
      const matchedKeywords = new Set<string>();
      const snippets: TopicMatchSnippet[] = [];

      validPapers.forEach((paper, paperIdx) => {
        const paperLower = paper.content.toLowerCase();
        let paperHits = 0;
        const paperMatchedTerms: string[] = [];

        // 1. High-precision phrase hits
        for (const phrase of topic.phrases) {
          const hits = countOccurrences(paperLower, phrase);
          if (hits > 0) {
            paperHits += hits;
            matchedKeywords.add(phrase);
            paperMatchedTerms.push(phrase);
          }
        }

        // 2. Keyword hits (only counted if phrase didn't already capture them, or strong domain term)
        let keywordMatchesInPaper = 0;
        for (const kw of topic.keywords) {
          if (paperMatchedTerms.some((p) => p.includes(kw))) continue;
          const hits = countOccurrences(paperLower, kw);
          if (hits > 0) {
            keywordMatchesInPaper += Math.min(hits, 2);
            matchedKeywords.add(kw);
            paperMatchedTerms.push(kw);
          }
        }

        // Require either a phrase match or >=2 distinct keyword hits (or 1 strong keyword when topic is short)
        const minKeywordsNeeded = topic.keywords.length <= 2 ? 1 : 2;
        if (paperHits > 0 || keywordMatchesInPaper >= minKeywordsNeeded) {
          const paperContribution = Math.max(1, paperHits + Math.ceil(keywordMatchesInPaper * 0.6));
          totalFrequency += paperContribution;
          yearsMatched.add(extractYearOrLabel(paper.title, paperIdx));

          const excerpt = findMatchingExcerpt(paper.content, paperMatchedTerms);
          if (excerpt && snippets.length < 3) {
            snippets.push({
              paperTitle: paper.title.trim() || `Paper ${paperIdx + 1}`,
              excerpt,
            });
          }
        }
      });

      return {
        id: `topic-${idx + 1}-${topic.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28)}`,
        name: topic.name,
        module: topic.module,
        frequency: totalFrequency,
        years: Array.from(yearsMatched).sort(),
        matchedKeywords: Array.from(matchedKeywords).slice(0, 5),
        snippets,
      };
    });

    const maxFrequency = rawScored.reduce((max, item) => Math.max(max, item.frequency), 0);

    const topics: TopicResult[] = rawScored
      .map((item) => ({
        ...item,
        priority: computePriority(item.frequency, item.years.length, validPapers.length, maxFrequency),
      }))
      .sort((a, b) => {
        if (b.frequency !== a.frequency) return b.frequency - a.frequency;
        if (b.years.length !== a.years.length) return b.years.length - a.years.length;
        return a.name.localeCompare(b.name);
      });

    return {
      topics,
      analyzedAt: new Date().toISOString(),
      totalPapers: validPapers.length,
      totalUnits: unitCount,
      provider: 'local-heuristic',
    };
  }
}

/**
 * Single exported service instance.
 * To upgrade to a secure AI backend later, implement TopicAnalysisService
 * pointing to `/api/analyze-topics` and swap this export without touching UI code.
 */
export const topicAnalysisService: TopicAnalysisService = new LocalTopicAnalysisService();
