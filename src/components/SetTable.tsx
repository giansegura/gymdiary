import type { Exercise, SetEntry } from '../lib/types.ts';
import type { MouseEvent, Ref } from 'react';
import { useLocale } from '../i18n/context.ts';
import { Icon } from './Icon.tsx';
import { SetRow } from './SetRow.tsx';

const setNumbers = (exercise: Exercise) => Array.from({ length: exercise.sets }, (_, i) => i + 1);

type Props = {
  exercise: Exercise;
  sets: Record<number, SetEntry> | undefined;
  activeSet: number | null | undefined;
  activeRow: Ref<HTMLDivElement>;
  level: 1 | 2;
  noted: boolean;
  onSaveField: (exerciseId: string, set: number, field: 'weight' | 'reps', value: string) => void;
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
  onSaveField,
  onTogglePC,
  onToggleDone,
  onMore,
}: Props) {
  const { t, unit } = useLocale();
  const Heading = level === 1 ? 'h1' : 'h2';

  return (
    <section className="exercise" aria-label={exercise.name}>
      <div className="exercise-head">
        <div className="exercise-heading">
          <Heading className="exercise-title">{exercise.name}</Heading>
          <p className="exercise-target">{exercise.sets} × {exercise.reps}</p>
        </div>
        <button
          className={`icon-btn${noted ? ' on' : ''}`}
          aria-label={t.setTable.notes(exercise.name, noted)}
          onClick={onMore}
        >
          <Icon name="more" />
        </button>
      </div>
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
              offerBodyWeight={!!exercise.allowBW && active}
              onSaveField={(field, value) => onSaveField(exercise.id, n, field, value)}
              onTogglePC={() => onTogglePC(exercise.id, n)}
              onToggleDone={() => onToggleDone(exercise, n)}
            />
          );
        })}
      </div>
    </section>
  );
}
