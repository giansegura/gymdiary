import type { Exercise, Group, Workout } from '../lib/types.ts';
import { countDone } from '../lib/workout.ts';
import { useLocale } from '../i18n/context.ts';
import { Icon } from './Icon.tsx';
import { Sheet } from './Sheet.tsx';

type IndexRowProps = {
  exercise: Exercise;
  number: number;
  workout: Workout;
  current: boolean;
  onPick: () => void;
};

function IndexRow({ exercise, number, workout, current, onPick }: IndexRowProps) {
  const { t } = useLocale();
  const done = countDone(workout, exercise);
  const complete = done === exercise.sets;
  return (
    <button className="index-row" aria-current={current ? 'true' : undefined} onClick={onPick}>
      <span className="index-num">{number}</span>
      <span className="index-main">
        <span className="index-name">{exercise.name}</span>
        <span className="index-target">{exercise.sets} × {exercise.reps}</span>
      </span>
      {current && <span className="badge">{t.index.now}</span>}
      <span className="index-count" aria-hidden="true">{done}/{exercise.sets}</span>
      <span className="sr-only">{t.index.count(done, exercise.sets)}</span>
      {complete && <Icon name="check" size={20} strokeWidth={3.5} />}
    </button>
  );
}

type Props = {
  groups: Group[];
  workout: Workout;
  currentIndex: number;
  opener?: HTMLElement | null;
  onPick: (groupIndex: number) => void;
  onClose: () => void;
};

export function WorkoutIndex({ groups, workout, currentIndex, opener, onPick, onClose }: Props) {
  const { t } = useLocale();
  const numberOf = (groupPosition: number, exercisePosition: number) =>
    groups.slice(0, groupPosition).reduce((sum, group) => sum + group.exercises.length, 0) + exercisePosition + 1;

  return (
    <Sheet labelledBy="index-title" opener={opener} onClose={onClose}>
      <div className="sheet-head">
        <h2 id="index-title" className="sheet-title">{t.index.title}</h2>
        <button className="round-btn" aria-label={t.common.close} autoFocus onClick={onClose}>
          <Icon name="close" size={20} />
        </button>
      </div>
      <div className="index-list">
        {groups.map((group, groupPosition) => {
          const rows = group.exercises.map((exercise, exercisePosition) => (
            <IndexRow
              key={exercise.id}
              exercise={exercise}
              number={numberOf(groupPosition, exercisePosition)}
              workout={workout}
              current={groupPosition === currentIndex && !group.superset}
              onPick={() => onPick(groupPosition)}
            />
          ));
          return group.superset ? (
            <div key={group.exercises[0].id} className="index-superset">
              <span className="kicker">
                {t.index.superset}{groupPosition === currentIndex && <span className="badge">{t.index.now}</span>}
              </span>
              {rows}
            </div>
          ) : rows;
        })}
      </div>
    </Sheet>
  );
}
