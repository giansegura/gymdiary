import type { Exercise } from '../lib/types.ts';
import { useLocale } from '../i18n/context.ts';
import { Icon } from './Icon.tsx';
import { Sheet } from './Sheet.tsx';

type Props = {
  exercise: Exercise;
  note?: string;
  opener?: HTMLElement | null;
  onEditNote: () => void;
  onShowProgress: () => void;
  onClose: () => void;
};

export function ExerciseMore({ exercise, note, opener, onEditNote, onShowProgress, onClose }: Props) {
  const { t } = useLocale();
  const planNotes = exercise.notes?.trim();

  return (
    <Sheet labelledBy="more-title" opener={opener} onClose={onClose}>
      <div className="sheet-head">
        <h2 id="more-title" className="sheet-title">{exercise.name}</h2>
        <button className="round-btn" aria-label={t.common.close} autoFocus onClick={onClose}>
          <Icon name="close" size={20} />
        </button>
      </div>
      {planNotes && (
        <div className="more-block">
          <span className="kicker">{t.more.planNotes}</span>
          <p className="more-text">{planNotes}</p>
        </div>
      )}
      {note && (
        <div className="more-block">
          <span className="kicker">{t.more.todayNote}</span>
          <p className="more-text">{note}</p>
        </div>
      )}
      <div className="sheet-actions">
        <button className="btn" onClick={onEditNote}>{note ? t.more.editNote : t.more.addNote}</button>
        <button className="btn" onClick={onShowProgress}>{t.more.showProgress}</button>
      </div>
    </Sheet>
  );
}
