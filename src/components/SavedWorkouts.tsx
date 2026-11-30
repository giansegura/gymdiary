import type { Plan, Session } from '../lib/types.ts';
import { useEffect, useRef, useState } from 'react';
import { useLocale } from '../i18n/context.ts';
import { formatShortDate } from '../lib/format.ts';
import { periodAriaLabel } from '../lib/progress.ts';
import { sessionPlan, workoutExercises, workoutPlace, workoutsByMonth } from '../lib/savedWorkouts.ts';
import { workoutTotals } from '../lib/session.ts';
import { Icon } from './Icon.tsx';
import { SessionEditor } from './SessionEditor.tsx';
import { useBack } from './useBack.ts';
import { useRowFocus } from './useRowFocus.ts';
import { WorkoutSheet } from './WorkoutSheet.tsx';

type Props = {
  sessions: Session[];
  plans: Plan[];
  onCorrect: (session: Session, next: Session) => Promise<boolean>;
  onDelete: (session: Session) => Promise<boolean>;
  onBack: () => void;
};

type Open = { session: Session; opener: HTMLElement; exerciseId: string | null; focusId: string | null };

export const SavedWorkouts = ({ sessions, plans, onCorrect, onDelete, onBack }: Props) => {
  const locale = useLocale();
  const { t } = locale;
  const [open, setOpen] = useState<Open | null>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const remember = useRowFocus(!!open, listRef, backRef);
  useBack(onBack);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const months = workoutsByMonth(sessions);
  const positions = new Map(months.flatMap(month => month.workouts).map((session, i) => [session, i]));

  const openWorkout = (session: Session, opener: HTMLElement) => {
    remember(opener);
    setOpen({ session, opener, exerciseId: null, focusId: null });
  };

  const openExercise = (exerciseId: string) => setOpen(current => current && { ...current, exerciseId });

  const closeExercise = () =>
    setOpen(current => current && { ...current, exerciseId: null, focusId: current.exerciseId });

  const correct = async (session: Session, next: Session) => {
    if (!(await onCorrect(session, next))) return false;
    setOpen(current => current && { ...current, session: next });
    return true;
  };

  const remove = async (session: Session) => {
    if (!(await onDelete(session))) return false;
    setOpen(null);
    return true;
  };

  const row = (session: Session) => {
    const { day, planName, dayLabel } = workoutPlace(session, plans, locale);
    const totals = workoutTotals(session.exercises);
    return (
      <button
        key={`${session.date}:${positions.get(session)}`}
        className="recent-row tappable workout-row"
        onClick={(e) => openWorkout(session, e.currentTarget)}
      >
        <span className="dot" style={{ background: day?.color ?? 'var(--line-strong)' }} />
        <span className="edit-row-text">
          <span className="edit-row-title">{formatShortDate(new Date(session.date), locale)} · {dayLabel}</span>
          {' '}
          <span className="edit-row-meta">
            {planName} · {t.common.exercises(totals.exercises)}, {t.common.sets(totals.sets)}
          </span>
        </span>
        <Icon name="right" size={18} />
      </button>
    );
  };

  const dialog = ({ session, opener, exerciseId, focusId }: Open) => {
    if (exerciseId === null) {
      return (
        <WorkoutSheet
          session={session}
          plans={plans}
          opener={opener}
          focusId={focusId}
          onOpenExercise={openExercise}
          onDelete={() => remove(session)}
          onClose={() => setOpen(null)}
        />
      );
    }
    const { exercise } = workoutExercises(session, plans, locale).find(logged => logged.exercise.id === exerciseId)!;
    return (
      <SessionEditor
        plan={sessionPlan(session, plans)}
        session={session}
        exercise={exercise}
        color="var(--fg)"
        opener={opener}
        onSave={(next) => correct(session, next)}
        onDelete={() => remove(session)}
        onClose={closeExercise}
      />
    );
  };

  return (
    <>
      <header className="page-top">
        <button ref={backRef} className="back-btn" autoFocus onClick={onBack}>
          <Icon name="back" size={20} />
          {t.savedWorkouts.back}
        </button>
      </header>
      <h1 className="page-title">{t.savedWorkouts.title}</h1>
      {sessions.length > 0 && <p className="page-hint">{t.savedWorkouts.hint}</p>}
      <div ref={listRef}>
        {sessions.length === 0 && <p className="empty-text">{t.savedWorkouts.empty}</p>}
        {months.map(({ start, workouts }) => (
          <section key={start.getTime()} className="workout-month">
            <h2 className="kicker">
              {Number.isNaN(start.getTime()) ? t.savedWorkouts.noDate : periodAriaLabel(start, 'month', locale)}
            </h2>
            {workouts.map(row)}
          </section>
        ))}
      </div>
      {open && dialog(open)}
    </>
  );
};
