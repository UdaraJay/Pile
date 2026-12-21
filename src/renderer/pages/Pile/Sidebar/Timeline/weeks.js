export const MIN_TIMELINE_YEAR = 1900;

// Build the per-day entry counts and parent-day set used by the timeline.
// Replies live inside their parent thread and are not viewable as top-level
// entries, so they must not create dots for days that have no parent entry.
export const buildTimelineEntryIndexes = (index, toDateKey) => {
  const countsByDate = new Map();
  const parentDates = new Set();

  if (!index) return { countsByDate, parentDates };

  Array.from(index).forEach(([, metadata]) => {
    if (metadata.isReply) return;
    try {
      const key = toDateKey(new Date(metadata.createdAt));
      countsByDate.set(key, (countsByDate.get(key) || 0) + 1);
      parentDates.add(key);
    } catch (error) {
      // Ignore malformed entries; they are already skipped elsewhere.
    }
  });

  return { countsByDate, parentDates };
};

// The timeline shows Monday-boundary weeks, newest first. The first week is
// the current (possibly partial) week; every following week moves seven days
// back. Generation stops at MIN_TIMELINE_YEAR so Date never renders an
// absurdly early week.
export const buildWeeks = (count, now = new Date()) => {
  const weeks = [];
  const cursor = new Date(now);
  cursor.setHours(0, 0, 0, 0);

  const weekEnd = new Date(cursor);
  while (cursor.getDay() !== 1) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let weekStart = new Date(cursor);
  weeks.push({ start: weekStart, end: weekEnd });

  while (weeks.length < count) {
    const nextEnd = new Date(weekStart);
    nextEnd.setDate(nextEnd.getDate() - 1);
    const nextStart = new Date(nextEnd);
    nextStart.setDate(nextStart.getDate() - 6);
    if (nextStart.getFullYear() < MIN_TIMELINE_YEAR) break;
    weeks.push({ start: nextStart, end: nextEnd });
    weekStart = nextStart;
  }

  return weeks;
};
