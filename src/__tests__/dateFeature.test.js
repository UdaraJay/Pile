import {
  buildTimelineEntryIndexes,
  buildWeeks,
  MIN_TIMELINE_YEAR,
} from 'renderer/pages/Pile/Sidebar/Timeline/weeks';
import { toLocalDateKey } from 'renderer/context/TimelineContext';
import {
  getFilePathForNewPost,
  getWritingDateAsDate,
} from 'renderer/utils/fileOperations';

describe('timeline date range', () => {
  it('builds Monday-based weeks, newest first', () => {
    const now = new Date(2024, 2, 6, 15, 30); // Wednesday
    const weeks = buildWeeks(3, now);

    expect(weeks).toHaveLength(3);
    expect(weeks[0].start).toEqual(new Date(2024, 2, 4));
    expect(weeks[0].end).toEqual(new Date(2024, 2, 6));

    for (let i = 1; i < weeks.length; i += 1) {
      const previous = weeks[i - 1];
      const expectedEnd = new Date(previous.start);
      expectedEnd.setDate(expectedEnd.getDate() - 1);
      const expectedStart = new Date(expectedEnd);
      expectedStart.setDate(expectedStart.getDate() - 6);

      expect(weeks[i].end).toEqual(expectedEnd);
      expect(weeks[i].start).toEqual(expectedStart);
    }
  });

  it('renders much more than the old 40 days', () => {
    const weeks = buildWeeks(24, new Date(2024, 2, 6));
    const oldest = weeks[weeks.length - 1].start;
    const coveredDays = Math.round(
      (new Date(2024, 2, 6) - oldest) / (24 * 60 * 60 * 1000),
    );

    expect(weeks).toHaveLength(24);
    expect(coveredDays).toBeGreaterThan(40);
    expect(weeks[0].start.getDay()).toBe(1);
  });

  it('stops before rendering years earlier than the minimum', () => {
    const weeks = buildWeeks(10000, new Date(2024, 0, 1));

    expect(weeks.length).toBeLessThan(10000);
    expect(weeks[weeks.length - 1].start.getFullYear()).toBeGreaterThanOrEqual(
      MIN_TIMELINE_YEAR,
    );
  });
});

describe('timeline entry dots', () => {
  it('ignores replies so orphaned replies do not create dots', () => {
    const index = new Map([
      [
        'parent',
        {
          createdAt: new Date(2026, 11, 22, 1, 44).toISOString(),
          isReply: false,
        },
      ],
      [
        'orphaned-ai-reply',
        {
          createdAt: new Date(2026, 11, 21, 15, 57).toISOString(),
          isReply: true,
        },
      ],
    ]);

    const { countsByDate, parentDates } = buildTimelineEntryIndexes(
      index,
      toLocalDateKey,
    );

    expect(countsByDate.get('2026-12-22')).toBe(1);
    expect(countsByDate.has('2026-12-21')).toBe(false);
    expect(parentDates.has('2026-12-21')).toBe(false);
  });
});

describe('local date helpers', () => {
  it('uses the local calendar day', () => {
    expect(toLocalDateKey(new Date(2024, 2, 5, 23, 59, 59))).toBe('2024-03-05');
    expect(toLocalDateKey(new Date(2024, 2, 5, 0, 0, 0))).toBe('2024-03-05');
  });

  it('passes through date input values unchanged', () => {
    expect(toLocalDateKey('2024-03-05')).toBe('2024-03-05');
  });
});

describe('backdated entries', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('keeps the time of day but moves the calendar day', () => {
    const fixedNow = new Date(2024, 2, 20, 10, 20, 30, 123);
    jest.useFakeTimers();
    jest.setSystemTime(fixedNow);

    const backdated = getWritingDateAsDate('2024-03-05');

    expect(backdated.getFullYear()).toBe(2024);
    expect(backdated.getMonth()).toBe(2);
    expect(backdated.getDate()).toBe(5);
    expect(backdated.getHours()).toBe(10);
    expect(backdated.getMinutes()).toBe(20);
    expect(backdated.getSeconds()).toBe(30);
    expect(backdated.getMilliseconds()).toBe(123);
    expect(getWritingDateAsDate(null)).toBeNull();
  });

  it('builds the file path from the target date', () => {
    window.electron = {
      joinPath: (...parts) => parts.join('/'),
    };

    const filePath = getFilePathForNewPost(
      'D:/Pile',
      new Date(2024, 2, 5, 9, 8, 7),
    );
    const parts = filePath.split('/');

    expect(parts[0]).toBe('D:');
    expect(parts[1]).toBe('Pile');
    expect(parts[2]).toBe('2024');
    expect(parts[parts.length - 1]).toBe('240305-090807.md');
  });
});
