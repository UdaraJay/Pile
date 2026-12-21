import {
  useState,
  createContext,
  useContext,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import { useLocation } from 'react-router-dom';
import debounce from 'renderer/utils/debounce';

export const TimelineContext = createContext();

export const MIN_WRITING_DATE = '1900-01-01';

// Local calendar day as YYYY-MM-DD, matching <input type="date"> values.
// Built from local getters so a timezone offset can never shift the day.
export const toLocalDateKey = (date) => {
  if (typeof date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return date;
  }
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate(),
  ).padStart(2, '0')}`;
};

export const TimelineContextProvider = ({ children }) => {
  const location = useLocation();
  const [visibleIndex, _setVisibleIndex] = useState(0);
  const [closestDate, setClosestDate] = useState(new Date());
  // null means "at this moment". Kept separate from closestDate, which is
  // the date currently being viewed while scrolling the virtual list.
  const [writingDate, setWritingDate] = useState(null);
  const [focusSignal, setFocusSignal] = useState(0);
  const virtualListRef = useRef(null);

  // A writing date is chosen for one pile. Drop it when navigating (for
  // example, when switching piles) so it cannot leak into another journal.
  useEffect(() => {
    setWritingDate(null);
    setFocusSignal(0);
  }, [location.pathname]);

  const setVisibleIndex = debounce((index) => {
    _setVisibleIndex(index);
  }, 15);

  const scrollToIndex = useCallback((index = 0) => {
    if (!virtualListRef.current) return;
    if (index == -1) return;
    virtualListRef.current.scrollToIndex({
      index,
      align: 'end',
      behavior: 'auto',
    });
  }, []);

  // Point the "at this moment" editor at a day in the past and bring it
  // into view. Scrolling to an existing entry is still scrollToDate's job.
  const selectWritingDate = useCallback(
    (date) => {
      const dateKey = toLocalDateKey(date);
      const todayKey = toLocalDateKey(new Date());
      // The picker only offers past dates; enforce the same range in state.
      if (dateKey > todayKey || dateKey < MIN_WRITING_DATE) return;
      setWritingDate(dateKey);
      scrollToIndex(0);
      // The list is back at "today", so keep the scrubber/header in sync.
      setClosestDate(new Date().toISOString());
      setFocusSignal((signal) => signal + 1);
    },
    [scrollToIndex],
  );

  const clearWritingDate = useCallback(() => {
    setWritingDate(null);
    setFocusSignal((signal) => signal + 1);
  }, []);

  const timelineContextValue = {
    virtualListRef,
    visibleIndex,
    closestDate,
    setClosestDate,
    scrollToIndex,
    setVisibleIndex,
    writingDate,
    selectWritingDate,
    clearWritingDate,
    focusSignal,
  };

  return (
    <TimelineContext.Provider value={timelineContextValue}>
      {children}
    </TimelineContext.Provider>
  );
};

export const useTimelineContext = () => useContext(TimelineContext);
