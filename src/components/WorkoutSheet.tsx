import type { Plan, Session } from '../lib/types.ts';
import { useState } from 'react';
import { useLocale } from '../i18n/context.ts';
import { formatSavedDate } from '../lib/format.ts';
import { workoutExercises, workoutPlace } from '../lib/savedWorkouts.ts';
import { workoutTotals } from '../lib/session.ts';
import { ConfirmSheet } from './ConfirmSheet.tsx';
import { Icon } from './Icon.tsx';
import { SetsText } from './SetsText.tsx';
import { Sheet } from './Sheet.tsx';
import { useTapGuard } from './useTapGuard.ts';

type Props = {
  session: Session;
  plans: Plan[];
  opener?: HTMLElement | null;
  focusId: string | null;
  onOpenExercise: (id: string) => void;
  onDelete: () => Promise<boolean>;
  onClose: () => void;
};

export const WorkoutSheet = ({ session, plans, opener, focusId, onOpenExercise, onDelete, onClose }: Props) => {
  const locale = useLocale();
  const { t } = locale;
  const [confirming, setConfirming] = useState(false);
  const [returning, guardReturn] = useTapGuard(focusId !== null);
  const when = formatSavedDate(new Date(session.date), new Date(), locale);
  const { planName, dayLabel } = workoutPlace(session, plans, locale);
  const logged = workoutExercises(session, plans, locale);
  const returnsToRow = logged.some(({ exercise }) => exercise.id === focusId);
  const totals = workoutTotals(session.exercises);
  const exercises = t.common.exercises(totals.exercises);
  const sets = t.common.sets(totals.sets);

  const cancelRemove = () => {
    guardReturn();
    setConfirming(false);
  };

  if (confirming) {
    return (
      <ConfirmSheet
        title={t.editSession.removeTitle}
        text={t.editSession.removeText(when, dayLabel, exercises, sets)}
        confirmLabel={t.editSession.removeConfirm}
        danger
        opener={opener}
        onConfirm={() => void onDelete()}
        onCancel={cancelRemove}
      />
    );
  }

  return (
    <Sheet labelledBy="workout-sheet-title" opener={opener} guarded={returning} onClose={onClose}>
      <div className="sheet-head">
        <div className="sheet-heading">
          <p className="kicker">{when} · {planName}</p>
          <h2 id="workout-sheet-title" className="sheet-title">{dayLabel}</h2>
        </div>
        <button className="round-btn big" aria-label={t.common.close} autoFocus={!returnsToRow} onClick={onClose}>
          <Icon name="close" size={20} />
        </button>
      </div>
      {logged.length > 0 && (
        <>
          <p className="sheet-hint">{t.savedWorkouts.exercisesHint}</p>
          <div className="workout-rows">
            {logged.map(({ exercise, sets: done }) => (
              <button
                key={exercise.id}
                className="recent-row tappable"
                autoFocus={exercise.id === focusId}
                onClick={() => onOpenExercise(exercise.id)}
              >
                <span className="recent-text">
                  <span className="recent-name">{exercise.name}</span>
                  {' '}
                  {done.length > 0
                    ? <span className="recent-sets"><SetsText sets={done} /></span>
                    : <span className="recent-none">{t.savedWorkouts.noSets}</span>}
                </span>
                <Icon name="right" size={18} />
              </button>
            ))}
          </div>
        </>
      )}
      <div className="sheet-actions stacked">
        <button className="btn quiet danger-text delete-all" onClick={() => setConfirming(true)}>
          {t.editSession.remove(exercises, sets)}
        </button>
      </div>
    </Sheet>
  );
};
