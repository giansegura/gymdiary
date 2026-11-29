import type { Exercise, SetEntry } from '../lib/types.ts';
import type { LastNote } from '../lib/exerciseHistory.ts';
import type { Field } from '../lib/logSet.ts';
import { useId, type MouseEvent, type Ref } from 'react';
import { useLocale, type LocaleValue } from '../i18n/context.ts';
import { formatShortDate } from '../lib/format.ts';
import { Icon } from './Icon.tsx';
import { SetRow } from './SetRow.tsx';
import { SetsText } from './SetsText.tsx';

const setNumbers = (exercise: Exercise) => Array.from({ length: exercise.sets }, (_, i) => i + 1);

const missingText = (fields: Field[], { t }: LocaleValue) => {
  if (fields.length === 0) return '';
  if (fields.length > 1) return t.setTable.missingBoth;
  return fields[0] === 'weight' ? t.setTable.missingWeight : t.setTable.missingReps;
};

type Props = {
  exercise: Exercise;
  sets: Record<number, SetEntry> | undefined;
  activeSet: number | null | undefined;
  activeRow: Ref<HTMLDivElement>;
  level: 1 | 2;
  noted: boolean;
  lastSets: SetEntry[];
  previousNote: LastNote | null;
  attempted: number | null;
  missing: (set: number) => Field[];
  unreadable: (set: number) => string | undefined;
  onMissing: (exerciseId: string, set: number) => void;
  onSaveField: (exerciseId: string, set: number, field: Field, value: string) => void;
  onUnreadable: (exerciseId: string, set: number, text: string, before: string | undefined) => void;
  onLeaveWeight: (exerciseId: string) => void;
  onTogglePC: (exerciseId: string, set: number) => void;
  onToggleDone: (exercise: Exercise, set: number) => void;
  onMore: (e: MouseEvent<HTMLButtonElement>) => void;
};

export function SetTable({
  exercise,
  sets,
  activeSet,
  activeRow,
  level,
  noted,
  lastSets,
  previousNote,
  attempted,
  missing,
  unreadable,
  onMissing,
  onSaveField,
  onUnreadable,
  onLeaveWeight,
  onTogglePC,
  onToggleDone,
  onMore,
}: Props) {
  const locale = useLocale();
  const { t, unit } = locale;
  const superset = level === 2;
  const Heading = superset ? 'h2' : 'h1';
  const onTurn = activeSet != null;
  const marked = noted || (superset && !!previousNote);
  const isUnreadable = (set: number) => unreadable(set) !== undefined;
  const attemptText = () => {
    if (attempted === null) return '';
    return isUnreadable(attempted) ? t.setTable.notWeight : missingText(missing(attempted), locale);
  };
  const notice = attemptText() || (setNumbers(exercise).some(isUnreadable) ? t.setTable.notWeight : '');
  const hideLine = !!notice || (superset && !onTurn);
  const noticeId = useId();
  const noticeDescribes = (set: number) => notice === t.setTable.notWeight && isUnreadable(set);

  return (
    <section className={`exercise${notice ? ' missing' : ''}`} aria-label={exercise.name}>
      <div className="exercise-head">
        <div className="exercise-heading">
          <Heading className="exercise-title">{exercise.name}</Heading>
          <p className="exercise-target">{exercise.sets} × {exercise.reps}</p>
        </div>
        <button
          className={`icon-btn${marked ? ' on' : ''}`}
          aria-label={t.setTable.notes(exercise.name, marked, superset)}
          onClick={onMore}
        >
          <Icon name="more" />
        </button>
      </div>
      <div className="exercise-line">
        <p className={`last-line${hideLine ? ' off' : ''}`}>
          {lastSets.length > 0
            ? <>{t.setTable.lastTime} <strong><SetsText sets={lastSets} /></strong></>
            : t.setTable.firstTime}
        </p>
        <p id={noticeId} className="field-message" role="status">{notice}</p>
      </div>
      {!superset && previousNote && (
        <p className="note-line">
          {t.setTable.previousNote(formatShortDate(new Date(previousNote.date), locale), previousNote.text)}
        </p>
      )}
      {exercise.allowBW && (
        <button
          className={`btn small bw${onTurn ? '' : ' off'}`}
          aria-pressed={onTurn && !isUnreadable(activeSet) && sets?.[activeSet]?.weight === 'PC'}
          onClick={() => onTurn && onTogglePC(exercise.id, activeSet)}
        >
          {t.setTable.bodyWeight}
        </button>
      )}
      <div className="sets">
        <div className="sets-head" aria-hidden="true">
          <span />
          <span>{unit}</span>
          <span>{t.setTable.reps}</span>
          <span />
        </div>
        {setNumbers(exercise).map(n => {
          const active = n === activeSet;
          return (
            <SetRow
              key={n}
              name={exercise.name}
              target={exercise.reps}
              n={n}
              set={sets?.[n] ?? {}}
              active={active}
              rowRef={active ? activeRow : undefined}
              missing={missing(n)}
              unreadable={unreadable(n)}
              describedBy={noticeDescribes(n) ? noticeId : undefined}
              onMissing={() => onMissing(exercise.id, n)}
              onSaveField={(field, value) => onSaveField(exercise.id, n, field, value)}
              onUnreadable={(text, before) => onUnreadable(exercise.id, n, text, before)}
              onLeaveWeight={() => onLeaveWeight(exercise.id)}
              onTogglePC={() => onTogglePC(exercise.id, n)}
              onToggleDone={() => onToggleDone(exercise, n)}
            />
          );
        })}
      </div>
    </section>
  );
}
