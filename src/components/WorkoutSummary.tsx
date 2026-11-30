import type { Day, Plan, Session, SetEntry, Workout } from '../lib/types.ts';
import { useEffect, useState } from 'react';
import { useLocale, type LocaleValue } from '../i18n/context.ts';
import { formatLongDate, formatWeightGain } from '../lib/format.ts';
import { doneSets } from '../lib/history.ts';
import { allEntries, countedSets, exerciseEntries, lastTime, type LastTime } from '../lib/exerciseHistory.ts';
import { entrySets, recordKind } from '../lib/records.ts';
import { parseWeight } from '../lib/units.ts';
import { formatElapsed, isLongWorkout } from '../lib/workout.ts';
import { Icon } from './Icon.tsx';
import { SetsText } from './SetsText.tsx';

const maxWeight = (sets: SetEntry[]) => {
  const weights = sets.map(set => parseWeight(set.weight)).filter(w => !Number.isNaN(w));
  return weights.length > 0 ? Math.max(...weights) : null;
};

const gain = (sets: SetEntry[], last: LastTime | null, locale: LocaleValue) => {
  const now = maxWeight(sets);
  const before = last ? maxWeight(Object.values(last.sets)) : null;
  const text = now !== null && before !== null ? formatWeightGain(now, before, locale) : null;
  return text ? `+${text}` : null;
};

const useElapsed = (startedAt: number) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  return Math.max(0, Math.floor((now - startedAt) / 1000));
};

const TimeTile = ({ startedAt }: { startedAt: number }) => {
  const { t } = useLocale();
  const elapsed = useElapsed(startedAt);
  if (isLongWorkout(elapsed)) return null;
  return (
    <div className="tile">
      <span className="tile-value" role="timer" aria-label={t.summary.timer}>{formatElapsed(elapsed)}</span>
      <span className="tile-label">{t.summary.totalTime}</span>
    </div>
  );
};

type Props = {
  day: Day;
  workout: Workout;
  sessions: Session[];
  plans: Plan[];
  planId: string | undefined;
  startedAt: number;
  completed: number;
  total: number;
  onBack: () => void;
  onSave: () => void;
};

export function WorkoutSummary({ day, workout, sessions, plans, planId, startedAt, completed, total, onBack, onSave }: Props) {
  const locale = useLocale();
  const { t } = locale;
  const left = total - completed;
  const rows = day.exercises
    .map(exercise => ({ exercise, sets: doneSets(workout[exercise.id]) }))
    .filter(row => row.sets.length > 0);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="workout summary" style={{ '--accent': day.color }}>
      <header className="page-top">
        <button className="back-btn" onClick={onBack}>
          <Icon name="back" size={20} />
          {t.summary.back}
        </button>
      </header>
      <main className="workout-main">
        <div>
          <p className="kicker accent">{day.label} · {formatLongDate(new Date(startedAt), locale)}</p>
          <h1 className="summary-title">
            {left === 0 ? t.summary.complete : t.summary.left(left, t.common.sets(left))}
          </h1>
        </div>
        <div className="tiles">
          <div className="tile">
            <span className="tile-value">{completed}/{total}</span>
            <span className="tile-label">{t.summary.setsDone}</span>
          </div>
          <TimeTile startedAt={startedAt} />
        </div>
        {rows.length > 0 ? (
          <section className="summary-list">
            <h2 className="kicker">{t.summary.done}</h2>
            {rows.map(({ exercise, sets }) => {
              const up = gain(sets, lastTime(exerciseEntries(sessions, plans, planId, exercise)), locale);
              const record = recordKind(
                Object.values(countedSets({ exercises: workout, unit: 'kg' }, exercise.id)),
                allEntries(sessions, plans, planId, exercise).flatMap(entrySets),
                locale.unit,
              );
              return (
                <div key={exercise.id} className="summary-row">
                  <span className="summary-head">
                    <span className="summary-name">{exercise.name}</span>
                    {(record || up) && (
                      <span className="badges">
                        {record && <span className="badge">{t.common.record}</span>}
                        {up && <span className="badge outline">{up}</span>}
                      </span>
                    )}
                  </span>
                  <span className="summary-sets"><SetsText sets={sets} /></span>
                </div>
              );
            })}
          </section>
        ) : (
          <p className="empty-text">{t.summary.none}</p>
        )}
      </main>
      <footer className="workout-foot">
        <button
          className="btn primary big"
          aria-label={t.summary.saveLabel(completed, total)}
          disabled={completed === 0}
          onClick={onSave}
        >
          {t.summary.save}
        </button>
      </footer>
    </div>
  );
}
