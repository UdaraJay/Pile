import {
  useEffect,
  useRef,
  useState,
  memo,
  useMemo,
  useCallback,
} from 'react';
import styles from './Timeline.module.scss';
import {
  useTimelineContext,
  toLocalDateKey,
} from 'renderer/context/TimelineContext';
import { useIndexContext } from 'renderer/context/IndexContext';
import { PlusIcon } from 'renderer/icons';
import { buildWeeks, MIN_TIMELINE_YEAR } from './weeks';

const INITIAL_WEEKS = 12;
const WEEKS_PER_BATCH = 12;
const WEEKS_PADDING = 6; // breathing room past the oldest entry (~original 40 days)
// Defensive ceiling so Date never has to render an absurd year.
const MAX_WEEKS = Math.ceil(
  (new Date().getFullYear() - MIN_TIMELINE_YEAR + 1) * 52.18
);

function isToday(date) {
  const today = new Date();

  return (
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear()
  );
}

const renderCount = (count) => {
  const maxDots = Math.min(count, 48);
  return (
    <div className={styles.counts}>
      {Array.from({ length: maxDots }, (_, i) => i).map((_, i) => (
        <div className={styles.count} key={i}></div>
      ))}
    </div>
  );
};

const DayComponent = memo(
  ({ date, count, hasParent, scrollToDate, selectWritingDate }) => {
    const dayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    const dayName = dayNames[date.getDay()];
    const dayNumber = date.getDate();

    return (
      <div
        onClick={() => {
          // Clicking a day with entries keeps the original navigation
          // behaviour (jump to that day's entry). Empty days have nothing
          // to jump to, so they become the writing target instead.
          if (hasParent) scrollToDate(date);
          else selectWritingDate(date);
        }}
        title={hasParent ? 'View entries for this day' : 'Write for this day'}
        className={`${styles.day} ${isToday(date) && styles.today} ${
          dayName == 'S' && styles.monday
        }`}
      >
        {hasParent && (
          <button
            type="button"
            className={styles.writeButton}
            title="Write a new entry for this day"
            aria-label="Write a new entry for this day"
            onClick={(event) => {
              event.stopPropagation();
              selectWritingDate(date);
            }}
          >
            <PlusIcon className={styles.writeIcon} />
          </button>
        )}
        {renderCount(count)}
        <div className={styles.dayLine}></div>
        <div className={styles.dayName}>{dayName}</div>
        <div className={styles.dayNumber}>{dayNumber}</div>
      </div>
    );
  }
);

const WeekComponent = memo(
  ({
    startDate,
    endDate,
    countsByDate,
    parentDates,
    scrollToDate,
    selectWritingDate,
  }) => {
    const weekOfMonth = Math.floor(startDate.getDate() / 7) + 1;
    const monthNames = [
      'January',
      'February',
      'March',
      'April',
      'May',
      'June',
      'July',
      'August',
      'September',
      'October',
      'November',
      'December',
    ];
    const monthName = monthNames[startDate.getMonth()];
    const year = startDate.getFullYear();
    let days = [];
    for (
      let date = new Date(startDate);
      date <= endDate;
      date.setDate(date.getDate() + 1)
    ) {
      const key = toLocalDateKey(date);
      days.push(
        <DayComponent
          key={date.toString()}
          date={new Date(date)}
          count={countsByDate.get(key) || 0}
          hasParent={parentDates.has(key)}
          scrollToDate={scrollToDate}
          selectWritingDate={selectWritingDate}
        />
      );
    }

    const weekOfMonthText = () => {
      switch (weekOfMonth) {
        case 1:
          return '1st week';
          break;
        case 2:
          return '2nd week';
          break;
        case 3:
          return '3rd week';
          break;
        case 4:
          return '4th week';
          break;
        default:
          return '';
      }
    };

    return (
      <div className={styles.week}>
        <div className={styles.text}>
          {monthName.substring(0, 3)} {year}
        </div>
        {days.reverse()}
        <div className={styles.line}></div>
      </div>
    );
  }
);

const Timeline = memo(() => {
  const scrollRef = useRef(null);
  const scrubRef = useRef(null);
  const { index } = useIndexContext();
  const {
    visibleIndex,
    scrollToIndex,
    closestDate,
    setClosestDate,
    selectWritingDate,
  } = useTimelineContext();
  const [parentEntries, setParentEntries] = useState([]);
  const [oldestDate, setOldestDate] = useState(new Date());
  const [weeksToRender, setWeeksToRender] = useState(INITIAL_WEEKS);
  const lastAppendRef = useRef(0);

  // Count entries once per index change instead of walking the whole index
  // for every single day rendered by the timeline.
  const { countsByDate, parentDates } = useMemo(() => {
    const counts = new Map();
    const parents = new Set();
    for (const [, metadata] of index) {
      try {
        const key = toLocalDateKey(new Date(metadata.createdAt));
        counts.set(key, (counts.get(key) || 0) + 1);
        if (!metadata.isReply) parents.add(key);
      } catch (error) {}
    }
    return { countsByDate: counts, parentDates: parents };
  }, [index]);

  //  Extract parent entries
  useEffect(() => {
    if (!index) return;
    const onlyParentEntries = Array.from(index).filter(
      ([key, metadata]) => !metadata.isReply
    );

    const lastEntry = onlyParentEntries[onlyParentEntries.length - 1];
    if (lastEntry) {
      const lastEntryDate = new Date(lastEntry[1].createdAt);
      setOldestDate(lastEntryDate);
    }

    setParentEntries(onlyParentEntries);
  }, [index]);

  // Keep the oldest entry (plus some breathing room) inside the rendered
  // range. The 1900 lower bound is the only ceiling; scrolling extends it
  // further back on demand.
  useEffect(() => {
    const daysBack = Math.max(
      0,
      Math.ceil((Date.now() - oldestDate.getTime()) / (24 * 60 * 60 * 1000))
    );
    const weeksNeeded = Math.ceil(daysBack / 7) + WEEKS_PADDING;
    setWeeksToRender((current) =>
      Math.max(current, Math.min(weeksNeeded, MAX_WEEKS))
    );
  }, [oldestDate]);

  // Identify most recent entry and it's date
  // This is for placing the scroller at the right position
  useEffect(() => {
    if (!parentEntries || parentEntries.length == 0) return;
    if (visibleIndex == 0) return;
    let current;
    if (parentEntries && visibleIndex > 0 && parentEntries[visibleIndex - 1]) {
      current = parentEntries[visibleIndex - 1][1];
    }
    if (!current) return;
    const createdAt = current.createdAt;
    setClosestDate(createdAt);
  }, [visibleIndex, parentEntries]);

  const scrollToDate = useCallback(
    (targetDate) => {
      try {
        let closestIndex = -1;
        let smallestDiff = Infinity;

        parentEntries.forEach((post, index) => {
          let postDate = new Date(post[1].createdAt);
          let diff = Math.abs(targetDate - postDate);
          if (diff < smallestDiff) {
            smallestDiff = diff;
            closestIndex = index;
          }
        });
        scrollToIndex(closestIndex);
      } catch (error) {
        console.error('Failed to scroll to entry', error);
      }
    },
    [parentEntries]
  );

  // Extend the rendered range while the user keeps scrolling towards older
  // weeks. Batches are limited by the 1900 lower bound in buildWeeks.
  const handleScroll = useCallback((event) => {
    const el = event.currentTarget;
    if (el.scrollTop + el.clientHeight < el.scrollHeight - 120) return;
    // Smooth programmatic scrolling can fire many scroll events in a row.
    const t = Date.now();
    if (t - lastAppendRef.current < 150) return;
    lastAppendRef.current = t;
    setWeeksToRender((count) => Math.min(count + WEEKS_PER_BATCH, MAX_WEEKS));
  }, []);

  // Same week layout as before (Monday-boundary weeks, newest first), just
  // generated in batches instead of stopping 40 days past the oldest entry.
  const createWeeks = useCallback(
    () =>
      buildWeeks(weeksToRender).map((week, index) => (
        <WeekComponent
          key={index}
          startDate={week.start}
          endDate={week.end}
          countsByDate={countsByDate}
          parentDates={parentDates}
          scrollToDate={scrollToDate}
          selectWritingDate={selectWritingDate}
        />
      )),
    [
      weeksToRender,
      countsByDate,
      parentDates,
      scrollToDate,
      selectWritingDate,
    ]
  );

  let weeks = useMemo(createWeeks, [createWeeks]);

  useEffect(() => {
    if (!scrubRef.current) return;
    if (!scrollRef.current) return;
    let oneDay = 24 * 60 * 60 * 1000;
    const now = new Date();
    const past = new Date(closestDate);
    let diffInMilliSeconds = Math.abs(now - past);
    let diffInDays = Math.round(diffInMilliSeconds / oneDay);

    let scrollOffset = 0;
    const distanceFromTop = 22 * diffInDays + 10;

    if (distanceFromTop > 400) {
      scrollOffset = distanceFromTop - 300;
    } else {
      scrollOffset = 0;
    }

    scrollRef.current.scroll({
      top: scrollOffset,
      behavior: 'smooth',
    });

    scrubRef.current.style.top = distanceFromTop + 'px';
  }, [closestDate]);

  return (
    <div
      ref={scrollRef}
      className={styles.timeline}
      onScroll={handleScroll}
    >
      {weeks}
      <div ref={scrubRef} className={styles.scrubber}></div>
    </div>
  );
});

export default Timeline;
