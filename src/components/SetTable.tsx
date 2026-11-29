import type { Exercise, SetEntry } from '../lib/types.ts';
import type { MouseEvent, Ref } from 'react';
import { useLocale } from '../i18n/context.ts';
import { Icon } from './Icon.tsx';
import { WeightInput } from './WeightInput.tsx';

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
          const set = sets?.[n] ?? {};
          const isBW = set.weight === 'PC';
          const active = n === activeSet;
          return (
            <div
              key={n}
              ref={active ? activeRow : undefined}
              className={`set-row${set.done ? ' done' : ''}${active ? ' active' : ''}`}
            >
              <span className="set-num">{n}</span>
              <div className="set-cell">
                {isBW ? (
                  <button
                    className="set-input pc"
                    aria-label={t.setTable.useBodyWeight(n)}
                    aria-pressed="true"
                    onClick={() => onTogglePC(exercise.id, n)}
                  >{t.common.bodyWeight}</button>
                ) : (
                  <WeightInput
                    name={exercise.name}
                    set={n}
                    weight={set.weight}
                    onChange={(value) => onSaveField(exercise.id, n, 'weight', value)}
                  />
                )}
                {exercise.allowBW && active && !isBW && (
                  <button
                    className="pc-btn"
                    aria-label={t.setTable.useBodyWeight(n)}
                    aria-pressed="false"
                    onClick={() => onTogglePC(exercise.id, n)}
                  >{t.common.bodyWeight}</button>
                )}
              </div>
              <input
                className="set-input"
                type="number"
                inputMode="numeric"
                autoComplete="off"
                aria-label={t.setTable.repsLabel(exercise.name, n, exercise.reps)}
                placeholder="—"
                value={set.reps || ''}
                onInput={(e) => onSaveField(exercise.id, n, 'reps', e.currentTarget.value)}
                onChange={() => {}}
              />
              <button
                className="set-check"
                aria-label={t.setTable.mark(exercise.name, n)}
                aria-pressed={!!set.done}
                aria-current={active ? 'step' : undefined}
                onClick={() => onToggleDone(exercise, n)}
              >
                <Icon name="check" size={26} strokeWidth={3} />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
