import type { Day, Plan, Session, SetEntry, Workout } from '../lib/types.ts';
import { useEffect, useRef, useState } from 'react';
import { useLocale, type LocaleValue } from '../i18n/context.ts';
import { formatLongDate, formatWeightGain } from '../lib/format.ts';
import { doneSets } from '../lib/history.ts';
import { allEntries, countedSets, exerciseEntries, lastTime, type LastTime } from '../lib/exerciseHistory.ts';
import { entrySets, recordKind } from '../lib/records.ts';
import { parseWeight } from '../lib/units.ts';
import { formatElapsed, isLongWorkout } from '../lib/workout.ts';
import { Icon } from './Icon.tsx';
import { InstallOffer } from './InstallOffer.tsx';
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

const secondsBetween = (from: number, to: number) => Math.max(0, Math.floor((to - from) / 1000));

const TimeTile = ({ seconds }: { seconds: number }) => {
  const { t } = useLocale();
  if (isLongWorkout(seconds)) return null;
  return (
    <div className="tile">
      <span className={`tile-value${seconds >= 3600 ? ' long' : ''}`} role="timer" aria-label={t.summary.timer}>
        {formatElapsed(seconds)}
      </span>
      <span className="tile-label">{t.summary.totalTime}</span>
    </div>
  );
};

const RunningTimeTile = ({ startedAt }: { startedAt: number }) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  return <TimeTile seconds={secondsBetween(startedAt, now)} />;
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
} & (
  | { savedAt?: never; onBack: () => void; onSave: () => void }
  | { savedAt: number; onInstall: () => void; onLater: () => void }
);

export function WorkoutSummary(props: Props) {
  const { day, workout, sessions, plans, planId, startedAt, completed, total } = props;
  const locale = useLocale();
  const { t } = locale;
  const title = useRef<HTMLHeadingElement>(null);
  const saved = props.savedAt !== undefined;
  const left = total - completed;
  const count = `${completed}/${total}`;
  const rows = day.exercises
    .map(exercise => ({ exercise, sets: doneSets(workout[exercise.id]) }))
    .filter(row => row.sets.length > 0);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (saved) title.current?.focus({ preventScroll: true });
  }, [saved]);

  return (
    <div className={`workout summary${saved ? ' saved' : ''}`} style={{ '--accent': day.color }}>
      {!saved && (
        <header className="page-top">
          <button className="back-btn" onClick={props.onBack}>
            <Icon name="back" size={20} />
            {t.summary.back}
          </button>
        </header>
      )}
      <main className="workout-main">
        <div>
          <p className="kicker accent">{day.label} · {formatLongDate(new Date(startedAt), locale)}</p>
          <h1 ref={title} className="summary-title" tabIndex={saved ? -1 : undefined}>
            {saved ? t.summary.saved : left === 0 ? t.summary.complete : t.summary.left(left, t.common.sets(left))}
          </h1>
        </div>
        <div className="tiles">
          <div className="tile">
            <span className={`tile-value${count.length > 5 ? ' wide' : ''}`}>{count}</span>
            <span className="tile-label">{t.summary.setsDone}</span>
          </div>
          {saved
            ? <TimeTile seconds={secondsBetween(startedAt, props.savedAt)} />
            : <RunningTimeTile startedAt={startedAt} />}
        </div>
        {saved && <InstallOffer onInstall={props.onInstall} onLater={props.onLater} />}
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
      {!saved && (
        <footer className="workout-foot">
          <button
            className="btn primary big"
            aria-label={t.summary.saveLabel(completed, total)}
            disabled={completed === 0}
            onClick={props.onSave}
          >
            {t.summary.save}
          </button>
        </footer>
      )}
    </div>
  );
}
