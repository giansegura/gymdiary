import type { Day, Exercise, Plan, Session } from '../lib/types.ts';
import { useState, type ReactNode } from 'react';
import { useLocale, type LocaleValue } from '../i18n/context.ts';
import { daysAgo, formatDayAgo, formatLongDate, formatShortDate, formatWeight } from '../lib/format.ts';
import { exerciseEntries, fillSets, lastTime } from '../lib/exerciseHistory.ts';
import { latestSession } from '../lib/session.ts';
import { groupExercises } from '../lib/superset.ts';
import { suggestDay } from '../lib/today.ts';
import { Icon } from './Icon.tsx';
import { InstallHint } from './InstallHint.tsx';

const totalSets = (day: Day) => day.exercises.reduce((sum, ex) => sum + ex.sets, 0);

const lastDone = (sessions: Session[], planId: string | undefined, day: Day, now: Date, locale: LocaleValue) => {
  const last = latestSession(sessions, planId, day.id);
  return last ? formatDayAgo(last.date, now, locale) : null;
};

const dayMeta = (sessions: Session[], planId: string | undefined, day: Day, now: Date, locale: LocaleValue) => {
  const { t } = locale;
  const last = lastDone(sessions, planId, day, now, locale);
  return [
    t.common.exercises(day.exercises.length),
    t.common.sets(totalSets(day)),
    ...(last ? [t.home.lastTime(last)] : []),
  ].join(' · ');
};

type ExerciseListProps = { day: Day; plans: Plan[]; planId: string | undefined; sessions: Session[] };

function ExerciseList({ day, plans, planId, sessions }: ExerciseListProps) {
  const locale = useLocale();
  const row = (ex: Exercise) => {
    const last = lastTime(exerciseEntries(sessions, plans, planId, ex));
    const weight = formatWeight(fillSets(last, 1)[1]?.weight, locale);
    return (
      <li key={ex.id} className="hero-ex">
        <span className="hero-ex-main">
          <span className="hero-ex-name">{ex.name}</span>
          <span className="hero-ex-target">{ex.sets} × {ex.reps}</span>
        </span>
        {weight && <span className="hero-ex-last">{weight}</span>}
      </li>
    );
  };

  return (
    <ol className="hero-list">
      {groupExercises(day.exercises).map(group => (group.superset ? (
        <li key={group.exercises[0].id} className="hero-superset">
          <span className="kicker">{locale.t.home.superset}</span>
          <ol className="hero-list">{group.exercises.map(row)}</ol>
        </li>
      ) : row(group.exercises[0])))}
    </ol>
  );
}

type OtherDayProps = { day: Day; text: string; onPick: (day: Day) => void };

function OtherDay({ day, text, onPick }: OtherDayProps) {
  const { t } = useLocale();
  const empty = day.exercises.length === 0;
  return (
    <button className="day-row" disabled={empty} onClick={() => onPick(day)}>
      <span className="dot" style={{ background: day.color }} />
      <span className="day-row-label">{day.label}</span>
      <span className="day-row-meta">{empty ? t.home.emptyDay : text}</span>
      {!empty && <Icon name="right" size={18} />}
    </button>
  );
}

type Props = {
  plan: Day[];
  plans: Plan[];
  planId: string | undefined;
  planName: string;
  sessions: Session[];
  now?: Date;
  notice?: ReactNode;
  onStartWorkout: (day: Day) => void;
  onOpenPlans: () => void;
  onOpenPlan: () => void;
};

export function Home({ plan, plans, planId, planName, sessions, now = new Date(), notice, onStartWorkout, onOpenPlans, onOpenPlan }: Props) {
  const locale = useLocale();
  const { t } = locale;
  const [chosenId, setChosenId] = useState<string | null>(null);
  const first = sessions.length === 0;
  const { doneToday, next } = suggestDay(plan, sessions, planId, now);
  const chosen = plan.find(d => d.id === chosenId && d.exercises.length > 0) ?? null;
  const done = chosen ? null : doneToday;
  const hero = chosen ?? done ?? next;
  const upcoming = done && next && next.id !== done.id ? next : null;
  const others = plan.filter(d => d.id !== hero?.id && d.id !== upcoming?.id);
  const today = formatLongDate(now, locale);

  const pick = (day: Day) => {
    setChosenId(day.id);
    window.scrollTo(0, 0);
  };

  const otherText = (day: Day) => {
    if (day.id === next?.id && !done) return t.home.nextUp;
    const last = latestSession(sessions, planId, day.id);
    if (!last) return t.home.noWorkouts;
    const days = daysAgo(last.date, now);
    if (days === 0) return t.home.doneToday;
    if (days === 1) return t.home.doneYesterday;
    return formatShortDate(new Date(last.date), locale);
  };

  return (
    <>
      <header className="home-top">
        <button className="plan-switcher" onClick={onOpenPlans}>
          <span>{planName}</span>
          <Icon name="down" size={18} />
        </button>
        <p className="brand" translate="no">{t.meta.appTitle}</p>
      </header>
      <h1 className="sr-only">{t.home.title}</h1>
      {notice}
      <InstallHint />
      {!hero ? (
        <div className="empty">
          <p className="empty-text">
            {plan.length === 0 ? t.home.noDays : t.home.noExercises}
          </p>
          <button className="btn" onClick={onOpenPlan}>{t.home.editPlan}</button>
        </div>
      ) : (
        <section className="hero" style={{ '--accent': hero.color }}>
          <p className="kicker accent">
            {done && <Icon name="check" size={18} strokeWidth={3.5} />}
            {done ? t.home.done : chosen ? t.home.chosen : first ? t.home.first : t.home.next} · {today}
          </p>
          <h2 className={`hero-title${done ? ' small' : ''}`}>{hero.label}</h2>
          {done && (
            <button className="btn quiet start" onClick={() => onStartWorkout(hero)}>{t.home.repeat}</button>
          )}
          {!done && (
            <>
              <p className="hero-meta">{dayMeta(sessions, planId, hero, now, locale)}</p>
              <ExerciseList day={hero} plans={plans} planId={planId} sessions={sessions} />
              <button className="btn primary big" onClick={() => onStartWorkout(hero)}>{t.home.start}</button>
              {first && <p className="page-hint center">{t.home.firstHint}</p>}
            </>
          )}
        </section>
      )}
      {upcoming && (
        <section className="upcoming" style={{ '--accent': upcoming.color }}>
          <h2 className="kicker">{t.home.upcoming}</h2>
          <p className="upcoming-title">
            <span className="dot big" style={{ background: upcoming.color }} />
            {upcoming.label}
          </p>
          <ExerciseList day={upcoming} plans={plans} planId={planId} sessions={sessions} />
          <button className="btn outline" onClick={() => onStartWorkout(upcoming)}>{t.home.startDay(upcoming.label)}</button>
        </section>
      )}
      {hero && others.length > 0 && (
        <section className="others">
          <h2 className="kicker">{t.home.others}</h2>
          {others.map(day => <OtherDay key={day.id} day={day} text={otherText(day)} onPick={pick} />)}
        </section>
      )}
    </>
  );
}
