import { useState, memo } from 'react';
import { DateTime } from 'luxon';
import styles from './NewPost.module.scss';
import Editor from '../Editor';
import {
  useTimelineContext,
  MIN_WRITING_DATE,
} from 'renderer/context/TimelineContext';

const NewPost = memo(() => {
  const { writingDate, selectWritingDate, clearWritingDate, focusSignal } =
    useTimelineContext();
  const [pickerOpen, setPickerOpen] = useState(false);
  const label = writingDate
    ? DateTime.fromISO(writingDate).toFormat('cccc, LLL dd, yyyy')
    : 'at this moment';

  return (
    <div className={styles.post}>
      <div className={`${styles.now} ${writingDate ? styles.active : ''}`}>
        <button
          type="button"
          className={styles.label}
          title="Choose the date for this entry"
          aria-expanded={pickerOpen}
          onClick={() => setPickerOpen((open) => !open)}
        >
          {label}
        </button>
        {writingDate && (
          <button
            type="button"
            className={styles.back}
            onClick={() => {
              clearWritingDate();
              setPickerOpen(false);
            }}
          >
            back to today
          </button>
        )}
        {pickerOpen && (
          <div className={styles.picker}>
            <input
              type="date"
              autoFocus
              min={MIN_WRITING_DATE}
              max={DateTime.now().toFormat('yyyy-MM-dd')}
              value={writingDate ?? ''}
              onChange={(event) => {
                if (event.target.value) selectWritingDate(event.target.value);
                setPickerOpen(false);
              }}
            />
          </div>
        )}
      </div>
      <div className={styles.editor}>
        <Editor editable writingDate={writingDate} focusSignal={focusSignal} />
      </div>
    </div>
  );
});

export default NewPost;
