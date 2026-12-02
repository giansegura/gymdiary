import type { Day, Exercise, Plan, Session } from '../lib/types.ts';
import type { Metric, Period } from '../lib/progress.ts';
import { useRef, useState } from 'react';
import { useLocale } from '../i18n/context.ts';
import { loadProgressExercise, saveProgressExercise } from '../lib/storage.ts';
import { sessionPlan } from '../lib/savedWorkouts.ts';
import { Icon } from './Icon.tsx';
import { ProgressChart } from './ProgressChart.tsx';
import { SavedWorkouts } from './SavedWorkouts.tsx';
import { SessionEditor } from './SessionEditor.tsx';
import { useRowFocus } from './useRowFocus.ts';

const optionValue = (day: Day, exercise: Exercise) => `${day.id}:${exercise.id}`;

type Props = {
  plan: Plan;
  plans: Plan[];
  sessions: Session[];
  period: Period;
  metric: Metric;
  onPeriodChange: (period: Period) => void;
  onMetricChange: (metric: Metric) => void;
  onCorrect: (session: Session, next: Session) => Promise<boolean>;
  onDelete: (session: Session) => Promise<boolean>;
};

export const Progress = ({
  plan,
  plans,
  sessions,
  period,
  metric,
  onPeriodChange,
  onMetricChange,
  onCorrect,
  onDelete,
}: Props) => {
  const { t } = useLocale();
  const days = plan.days.filter(d => d.exercises.length > 0);
  const [selected, setSelected] = useState<string | null>(loadProgressExercise);
  const [editing, setEditing] = useState<{ session: Session; exerciseId: string; opener: HTMLElement } | null>(null);
  const [allWorkouts, setAllWorkouts] = useState<'unopened' | 'open' | 'closed'>('unopened');
  const selectRef = useRef<HTMLSelectElement>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  const remember = useRowFocus(!!editing, chartRef, selectRef);

  const openSession = (session: Session, exerciseId: string, opener: HTMLElement) => {
    remember(opener);
    setEditing({ session, exerciseId, opener });
  };

  if (allWorkouts === 'open') {
    return (
      <SavedWorkouts
        sessions={sessions}
        plans={plans}
        onCorrect={onCorrect}
        onDelete={onDelete}
        onBack={() => setAllWorkouts('closed')}
      />
    );
  }

  const allButton = sessions.length > 0 && (
    <button
      className="btn outline all-workouts"
      autoFocus={allWorkouts === 'closed'}
      onClick={() => setAllWorkouts('open')}
    >
      {t.progress.allWorkouts(sessions.length)}
    </button>
  );

  const header = (
    <header className="page-top">
      <h1 className="page-title">{t.progress.title}</h1>
    </header>
  );

  if (days.length === 0) {
    return (
      <>
        {header}
        <p className="empty-text">{t.progress.empty}</p>
        {allButton}
      </>
    );
  }

  const day = days.find(d => d.exercises.some(ex => optionValue(d, ex) === selected)) ?? days[0];
  const exercise = day.exercises.find(ex => optionValue(day, ex) === selected) ?? day.exercises[0];

  const editor = () => {
    const { session, exerciseId, opener } = editing!;
    const loggedPlan = sessionPlan(session, plans);
    const logged = loggedPlan.days.flatMap(d => d.exercises).find(ex => ex.id === exerciseId);
    return (
      <SessionEditor
        plan={loggedPlan}
        session={session}
        exercise={logged ?? { ...exercise, id: exerciseId }}
        color={day.color}
        opener={opener}
        onSave={(next) => onCorrect(session, next)}
        onDelete={() => onDelete(session)}
        onClose={() => setEditing(null)}
      />
    );
  };

  return (
    <>
      {header}
      <div className="select-wrap">
        <select
          ref={selectRef}
          className="select"
          autoFocus={allWorkouts === 'closed' && sessions.length === 0}
          aria-label={t.progress.exercise}
          value={optionValue(day, exercise)}
          onChange={(e) => {
            setSelected(e.target.value);
            saveProgressExercise(e.target.value);
          }}
        >
          {days.map(d => (
            <optgroup key={d.id} label={d.label}>
              {d.exercises.map(ex => (
                <option key={ex.id} value={optionValue(d, ex)}>{ex.name}</option>
              ))}
            </optgroup>
          ))}
        </select>
        <Icon name="down" size={18} />
      </div>
      <p className="progress-day">
        <span className="dot" style={{ background: day.color }} />
        {day.label}
      </p>
      <div ref={chartRef}>
        <ProgressChart
          sessions={sessions}
          plans={plans}
          planId={plan.id}
          exercise={exercise}
          color={day.color}
          period={period}
          metric={metric}
          onPeriodChange={onPeriodChange}
          onMetricChange={onMetricChange}
          level={2}
          onOpenSession={openSession}
        />
      </div>
      {allButton}
      {editing && editor()}
    </>
  );
};
