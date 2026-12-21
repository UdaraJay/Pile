export const MIN_TIMELINE_YEAR = 1900;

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
