import type {
  ConfidenceLevel,
  PlanSettings,
  RevisionPlan,
  RevisionPlanDay,
  RevisionTask,
  TaskType,
  TopicResult,
} from '../types';

export function formatDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayISO(): string {
  return formatDateISO(new Date());
}

export function parseLocalDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}

export function addDaysISO(iso: string, offset: number): string {
  const date = parseLocalDate(iso);
  date.setDate(date.getDate() + offset);
  return formatDateISO(date);
}

export function daysBetweenISO(startISO: string, endISO: string): number {
  const start = parseLocalDate(startISO);
  const end = parseLocalDate(endISO);
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((end.getTime() - start.getTime()) / msPerDay);
}

export function formatDisplayDate(iso: string): string {
  const date = parseLocalDate(iso);
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

export function formatShortWeekday(iso: string): { weekday: string; day: string } {
  const date = parseLocalDate(iso);
  return {
    weekday: date.toLocaleDateString(undefined, { weekday: 'short' }).slice(0, 3),
    day: String(date.getDate()),
  };
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hrs = Math.floor(minutes / 60);
  const rem = minutes % 60;
  if (rem === 0) return `${hrs} ${hrs === 1 ? 'hr' : 'hrs'}`;
  return `${hrs}h ${rem}m`;
}

export interface PlanValidationResult {
  valid: boolean;
  error?: string;
  availableDates: string[];
  skippedUnavailableCount: number;
  daysUntilExam: number;
}

export function validatePlanWindow(
  settings: PlanSettings,
  fromDateISO: string = getTodayISO()
): PlanValidationResult {
  if (!settings.examDate) {
    return {
      valid: false,
      error: 'Please select an exam date.',
      availableDates: [],
      skippedUnavailableCount: 0,
      daysUntilExam: 0,
    };
  }

  const daysUntilExam = daysBetweenISO(fromDateISO, settings.examDate);
  if (daysUntilExam <= 0) {
    return {
      valid: false,
      error: 'Exam date must be in the future (at least tomorrow).',
      availableDates: [],
      skippedUnavailableCount: 0,
      daysUntilExam,
    };
  }

  const unavailableSet = new Set(settings.unavailableDates);
  const availableDates: string[] = [];
  let skippedUnavailableCount = 0;

  // Schedule from fromDateISO up to the day BEFORE examDate (inclusive of fromDateISO)
  for (let offset = 0; offset < daysUntilExam; offset++) {
    const candidate = addDaysISO(fromDateISO, offset);
    if (unavailableSet.has(candidate)) {
      skippedUnavailableCount += 1;
    } else {
      availableDates.push(candidate);
    }
  }

  if (availableDates.length === 0) {
    return {
      valid: false,
      error:
        'All days before your exam are marked unavailable. Remove at least one unavailable date or pick a later exam date.',
      availableDates: [],
      skippedUnavailableCount,
      daysUntilExam,
    };
  }

  if (availableDates.length === 1 && settings.dailyHours < 2) {
    return {
      valid: false,
      error:
        'Not enough study time before the exam (only 1 hour available). Increase daily study time to 2+ hours or adjust unavailable dates.',
      availableDates,
      skippedUnavailableCount,
      daysUntilExam,
    };
  }

  return {
    valid: true,
    availableDates,
    skippedUnavailableCount,
    daysUntilExam,
  };
}

interface PlannedTaskTemplate {
  topicIds: string[];
  topicNames: string[];
  module: string;
  taskType: TaskType;
  durationMinutes: number;
  weight: number;
  note?: string;
}

const CONFIDENCE_WEIGHT: Record<ConfidenceLevel, number> = {
  Low: 3.2,
  Medium: 1.5,
  High: 0.4,
};

function getDailyCapacityMinutes(dailyHours: PlanSettings['dailyHours']): number {
  if (dailyHours === 4) return 240; // 4+ hours realistic cap
  return dailyHours * 60;
}

function buildTaskBacklog(
  topics: TopicResult[],
  settings: PlanSettings,
  totalAvailableDays: number,
  dailyCapacityMinutes: number
): { coreTasks: PlannedTaskTemplate[]; finalTasks: PlannedTaskTemplate[] } {
  // Rank topics combining frequency (dominant) + low confidence boost
  const scoredTopics = [...topics]
    .slice(0, 12)
    .map((topic) => {
      const confidence: ConfidenceLevel = settings.topicConfidence[topic.id] || 'Medium';
      const frequencyScore = topic.frequency * 2.2 + topic.years.length * 1.5;
      const confidenceBoost = CONFIDENCE_WEIGHT[confidence];
      const priorityBonus = topic.priority === 'High' ? 4 : topic.priority === 'Medium' ? 2 : 0;
      return {
        topic,
        confidence,
        score: frequencyScore + confidenceBoost + priorityBonus,
      };
    })
    .sort((a, b) => b.score - a.score);

  const highTopics = scoredTopics.filter((t) => t.topic.priority === 'High' || t.score >= 8);
  const weakTopics = scoredTopics.filter((t) => t.confidence === 'Low');

  const learnTasks: PlannedTaskTemplate[] = [];
  const pyqTasks: PlannedTaskTemplate[] = [];
  const weakAreaTasks: PlannedTaskTemplate[] = [];
  const reviseTasks: PlannedTaskTemplate[] = [];

  const unitSlot = dailyCapacityMinutes <= 60 ? 30 : 45;
  const pyqSlot = dailyCapacityMinutes <= 60 ? 30 : 45;

  // Phase 1: Learn / core concepts for highest-priority & low-confidence topics first
  for (const item of scoredTopics) {
    const needsLearn = item.confidence === 'Low' || item.topic.priority === 'High';
    if (needsLearn) {
      learnTasks.push({
        topicIds: [item.topic.id],
        topicNames: [item.topic.name],
        module: item.topic.module,
        taskType: 'Learn',
        durationMinutes: item.confidence === 'Low' ? Math.min(60, dailyCapacityMinutes) : unitSlot,
        weight: item.score + 20,
        note:
          item.confidence === 'Low'
            ? 'Low confidence topic — focus on core definitions & worked examples'
            : `Appeared ${item.topic.frequency}× across ${item.topic.years.join(', ') || 'PYQs'}`,
      });
    }
  }

  // Phase 2: Solve PYQs on repeated topics
  for (const item of scoredTopics.slice(0, 8)) {
    if (item.topic.frequency > 0 || scoredTopics.length <= 4) {
      pyqTasks.push({
        topicIds: [item.topic.id],
        topicNames: [item.topic.name],
        module: item.topic.module,
        taskType: 'Solve PYQs',
        durationMinutes: pyqSlot,
        weight: item.score + 12,
        note:
          item.topic.years.length > 0
            ? `Practice past questions from ${item.topic.years.join(', ')}`
            : 'Write timed answers to past paper questions',
      });
    }
  }

  // Phase 3: Practice weak areas for Low confidence topics (or top 2 high-frequency if none marked Low)
  const weakTargets = weakTopics.length > 0 ? weakTopics : scoredTopics.slice(0, 2);
  for (const item of weakTargets.slice(0, 5)) {
    weakAreaTasks.push({
      topicIds: [item.topic.id],
      topicNames: [item.topic.name],
      module: item.topic.module,
      taskType: 'Practice weak areas',
      durationMinutes: unitSlot,
      weight: item.score + 10,
      note: 'Target tricky numericals, diagrams, and frequent mistake points',
    });
  }

  // Phase 4: Spaced Revision passes
  for (const item of scoredTopics.slice(0, 10)) {
    reviseTasks.push({
      topicIds: [item.topic.id],
      topicNames: [item.topic.name],
      module: item.topic.module,
      taskType: 'Revise',
      durationMinutes: 30,
      weight: item.score + 5,
      note: 'Active recall from condensed formula & key-point notes',
    });
  }

  // Interleave tasks naturally: Learn → Solve PYQs → Practice weak areas → Revise
  // while keeping highest priority topics earlier in the schedule.
  const coreTasks: PlannedTaskTemplate[] = [];
  const maxLen = Math.max(
    learnTasks.length,
    pyqTasks.length,
    weakAreaTasks.length,
    reviseTasks.length
  );

  // First push top learn + top PYQ pairs so Day 1-2 immediately tackle top repeated topics
  for (let i = 0; i < maxLen; i++) {
    if (learnTasks[i]) coreTasks.push(learnTasks[i]);
    if (pyqTasks[i]) coreTasks.push(pyqTasks[i]);
    if (weakAreaTasks[i]) coreTasks.push(weakAreaTasks[i]);
    if (reviseTasks[i]) coreTasks.push(reviseTasks[i]);
  }

  // Final exam readiness tasks reserved for the last 1–2 study days
  const topNames = (highTopics.length > 0 ? highTopics : scoredTopics)
    .slice(0, 4)
    .map((t) => t.topic.name);
  const topIds = (highTopics.length > 0 ? highTopics : scoredTopics)
    .slice(0, 4)
    .map((t) => t.topic.id);

  const finalTasks: PlannedTaskTemplate[] = [];
  if (totalAvailableDays >= 2) {
    finalTasks.push({
      topicIds: topIds,
      topicNames: topNames.slice(0, 3),
      module: 'Full Syllabus',
      taskType: 'Mock test / final revision',
      durationMinutes: Math.min(90, dailyCapacityMinutes),
      weight: 100,
      note: 'Timed full-paper mock test focusing on high-frequency PYQ patterns',
    });
  }
  finalTasks.push({
    topicIds: topIds,
    topicNames: topNames.slice(0, 4),
    module: 'Final Review',
    taskType: 'Mock test / final revision',
    durationMinutes: Math.min(60, dailyCapacityMinutes),
    weight: 100,
    note: 'Light final revision of formulas, diagrams, and high-priority summaries',
  });

  return { coreTasks, finalTasks };
}

function packTasksIntoDays(
  dates: string[],
  startDayNumber: number,
  dailyCapacityMinutes: number,
  coreTasks: PlannedTaskTemplate[],
  finalTasks: PlannedTaskTemplate[],
  idPrefix: string
): RevisionPlanDay[] {
  if (dates.length === 0) return [];

  const reserveFinalDays = dates.length >= 3 ? 1 : 0;
  const coreDates = reserveFinalDays > 0 ? dates.slice(0, dates.length - 1) : dates;
  const finalDates = reserveFinalDays > 0 ? dates.slice(dates.length - 1) : [];

  const days: RevisionPlanDay[] = coreDates.map((date, idx) => ({
    date,
    dayNumber: startDayNumber + idx,
    totalMinutes: 0,
    tasks: [],
  }));

  let taskCounter = 1;
  let dayIdx = 0;

  // Fill core days respecting daily study time
  for (const tpl of coreTasks) {
    if (days.length === 0) break;

    // Find next day with enough remaining capacity
    let placed = false;
    for (let attempt = 0; attempt < days.length; attempt++) {
      const idx = (dayIdx + attempt) % days.length;
      const day = days[idx];
      if (day.totalMinutes + tpl.durationMinutes <= dailyCapacityMinutes) {
        day.tasks.push({
          id: `${idPrefix}-t${taskCounter++}`,
          topicIds: tpl.topicIds,
          topicNames: tpl.topicNames,
          module: tpl.module,
          taskType: tpl.taskType,
          durationMinutes: tpl.durationMinutes,
          completed: false,
          note: tpl.note,
        });
        day.totalMinutes += tpl.durationMinutes;
        if (day.totalMinutes >= dailyCapacityMinutes - 15) {
          dayIdx = Math.min(idx + 1, days.length - 1);
        }
        placed = true;
        break;
      }
    }

    if (!placed) {
      // Capacity across all core days is full — keep plan realistic rather than overloading
      break;
    }
  }

  // If there are still empty core days (long runway before exam), add balanced spaced revision & PYQ drills
  const recyclePool = coreTasks.filter(
    (t) => t.taskType === 'Revise' || t.taskType === 'Solve PYQs' || t.taskType === 'Practice weak areas'
  );
  let recycleIdx = 0;
  for (const day of days) {
    while (day.totalMinutes < Math.min(60, dailyCapacityMinutes) && recyclePool.length > 0) {
      const tpl = recyclePool[recycleIdx % recyclePool.length];
      recycleIdx += 1;
      const dur = Math.min(tpl.durationMinutes, dailyCapacityMinutes - day.totalMinutes);
      if (dur < 20) break;
      day.tasks.push({
        id: `${idPrefix}-t${taskCounter++}`,
        topicIds: tpl.topicIds,
        topicNames: tpl.topicNames,
        module: tpl.module,
        taskType: tpl.taskType === 'Revise' ? 'Revise' : 'Solve PYQs',
        durationMinutes: dur,
        completed: false,
        note: 'Spaced reinforcement pass to lock in exam recall',
      });
      day.totalMinutes += dur;
    }
  }

  // Add reserved final day(s) for Mock test / final revision
  if (finalDates.length > 0) {
    finalDates.forEach((date, fIdx) => {
      const finalDay: RevisionPlanDay = {
        date,
        dayNumber: startDayNumber + coreDates.length + fIdx,
        totalMinutes: 0,
        tasks: [],
      };
      for (const ft of finalTasks) {
        if (finalDay.totalMinutes + ft.durationMinutes <= dailyCapacityMinutes || finalDay.tasks.length === 0) {
          const duration = Math.min(ft.durationMinutes, Math.max(30, dailyCapacityMinutes - finalDay.totalMinutes));
          finalDay.tasks.push({
            id: `${idPrefix}-f${taskCounter++}`,
            topicIds: ft.topicIds,
            topicNames: ft.topicNames,
            module: ft.module,
            taskType: ft.taskType,
            durationMinutes: duration,
            completed: false,
            note: ft.note,
          });
          finalDay.totalMinutes += duration;
        }
      }
      days.push(finalDay);
    });
  } else if (days.length > 0 && finalTasks.length > 0) {
    // Short runway (1–2 days): append a final mock/review task onto the last day if room
    const lastDay = days[days.length - 1];
    const lastFinal = finalTasks[finalTasks.length - 1];
    if (lastDay.totalMinutes + 30 <= dailyCapacityMinutes) {
      lastDay.tasks.push({
        id: `${idPrefix}-f${taskCounter++}`,
        topicIds: lastFinal.topicIds,
        topicNames: lastFinal.topicNames,
        module: lastFinal.module,
        taskType: 'Mock test / final revision',
        durationMinutes: Math.min(45, dailyCapacityMinutes - lastDay.totalMinutes),
        completed: false,
        note: lastFinal.note,
      });
      lastDay.totalMinutes += Math.min(45, dailyCapacityMinutes - lastDay.totalMinutes);
    }
  }

  return days.filter((d) => d.tasks.length > 0);
}

export function generateRevisionPlan(
  subjectName: string,
  topics: TopicResult[],
  settings: PlanSettings
): { plan?: RevisionPlan; error?: string } {
  if (topics.length === 0) {
    return { error: 'No analyzed topics available. Analyze your syllabus & PYQs first.' };
  }

  const validation = validatePlanWindow(settings, getTodayISO());
  if (!validation.valid) {
    return { error: validation.error };
  }

  const dailyCapacity = getDailyCapacityMinutes(settings.dailyHours);
  const { coreTasks, finalTasks } = buildTaskBacklog(
    topics,
    settings,
    validation.availableDates.length,
    dailyCapacity
  );

  const now = new Date().toISOString();
  const days = packTasksIntoDays(
    validation.availableDates,
    1,
    dailyCapacity,
    coreTasks,
    finalTasks,
    `plan-${Date.now()}`
  );

  return {
    plan: {
      id: `plan-${Date.now()}`,
      subjectName: subjectName.trim() || 'Exam Revision Plan',
      createdAt: now,
      updatedAt: now,
      settings,
      days,
      skippedUnavailableCount: validation.skippedUnavailableCount,
    },
  };
}

/**
 * Regenerates the remaining plan from today until the exam date:
 * - Preserves completed tasks on past days and today.
 * - Carries forward incomplete tasks from missed/past days + remaining schedule.
 * - Redistributes them cleanly across remaining available days respecting dailyHours & unavailableDates.
 */
export function regenerateRemainingPlan(
  existingPlan: RevisionPlan,
  topics: TopicResult[],
  updatedSettings?: PlanSettings
): { plan?: RevisionPlan; error?: string } {
  const settings = updatedSettings || existingPlan.settings;
  const todayISO = getTodayISO();

  const validation = validatePlanWindow(settings, todayISO);
  if (!validation.valid) {
    return { error: validation.error };
  }

  // Keep past days that have at least one completed task so progress history is preserved
  const preservedPastDays: RevisionPlanDay[] = [];
  const completedTodayTasks: RevisionTask[] = [];
  const carriedIncompleteTemplates: PlannedTaskTemplate[] = [];
  const completedKeys = new Set<string>();

  for (const day of existingPlan.days) {
    const completedTasks = day.tasks.filter((t) => t.completed);
    const incompleteTasks = day.tasks.filter((t) => !t.completed);

    for (const ct of completedTasks) {
      completedKeys.add(`${ct.topicIds.join(',')}|${ct.taskType}`);
    }

    if (day.date < todayISO) {
      if (completedTasks.length > 0) {
        preservedPastDays.push({
          ...day,
          tasks: completedTasks,
          totalMinutes: completedTasks.reduce((sum, t) => sum + t.durationMinutes, 0),
        });
      }
      // Missed past tasks get highest carry-forward priority
      for (const inc of incompleteTasks) {
        carriedIncompleteTemplates.push({
          topicIds: inc.topicIds,
          topicNames: inc.topicNames,
          module: inc.module,
          taskType: inc.taskType,
          durationMinutes: inc.durationMinutes,
          weight: 50,
          note: inc.note ? `Rescheduled · ${inc.note}` : 'Rescheduled from earlier study day',
        });
      }
    } else if (day.date === todayISO) {
      completedTodayTasks.push(...completedTasks);
    }
  }

  const dailyCapacity = getDailyCapacityMinutes(settings.dailyHours);
  const { coreTasks, finalTasks } = buildTaskBacklog(
    topics,
    settings,
    validation.availableDates.length,
    dailyCapacity
  );

  // Exclude already completed topic+taskType pairs so we don't repeat finished work
  const freshRemainingCore = coreTasks.filter(
    (t) => !completedKeys.has(`${t.topicIds.join(',')}|${t.taskType}`)
  );

  // Deduplicate carried tasks against freshRemainingCore
  const carriedKeys = new Set(
    carriedIncompleteTemplates.map((t) => `${t.topicIds.join(',')}|${t.taskType}`)
  );
  const combinedCore = [
    ...carriedIncompleteTemplates,
    ...freshRemainingCore.filter((t) => !carriedKeys.has(`${t.topicIds.join(',')}|${t.taskType}`)),
  ];

  // Calculate remaining capacity on today if today is available and already has completed tasks
  const startDayNum = preservedPastDays.length + 1;
  const regeneratedFutureDays = packTasksIntoDays(
    validation.availableDates,
    startDayNum,
    dailyCapacity,
    combinedCore,
    finalTasks,
    `regen-${Date.now()}`
  );

  // Re-attach completed tasks on today's card if today exists
  if (completedTodayTasks.length > 0) {
    const todayCard = regeneratedFutureDays.find((d) => d.date === todayISO);
    if (todayCard) {
      const completedMinutes = completedTodayTasks.reduce((sum, t) => sum + t.durationMinutes, 0);
      const remainingBudget = Math.max(0, dailyCapacity - completedMinutes);
      const trimmedNewTasks: RevisionTask[] = [];
      let addedMinutes = 0;
      for (const task of todayCard.tasks) {
        if (addedMinutes + task.durationMinutes <= remainingBudget) {
          trimmedNewTasks.push(task);
          addedMinutes += task.durationMinutes;
        }
      }
      todayCard.tasks = [...completedTodayTasks, ...trimmedNewTasks];
      todayCard.totalMinutes = completedMinutes + addedMinutes;
    } else {
      preservedPastDays.push({
        date: todayISO,
        dayNumber: preservedPastDays.length + 1,
        totalMinutes: completedTodayTasks.reduce((s, t) => s + t.durationMinutes, 0),
        tasks: completedTodayTasks,
      });
    }
  }

  const mergedDays = [...preservedPastDays, ...regeneratedFutureDays]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((d, idx) => ({
      ...d,
      dayNumber: idx + 1,
    }));

  return {
    plan: {
      ...existingPlan,
      updatedAt: new Date().toISOString(),
      settings,
      days: mergedDays,
      skippedUnavailableCount: validation.skippedUnavailableCount,
    },
  };
}
