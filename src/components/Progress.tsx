import type { Day, Exercise, Plan, Session } from '../lib/types.ts';
import type { Metric, Period } from '../lib/progress.ts';
import { useEffect, useRef, useState } from 'react';
import { useLocale } from '../i18n/context.ts';
import { Icon } from './Icon.tsx';
import { ProgressChart } from './ProgressChart.tsx';
import { SessionEditor } from './SessionEditor.tsx';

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
  const [selected, setSelected] = useState<string | null>(() => (days[0] ? optionValue(days[0], days[0].exercises[0]) : null));
  const [editing, setEditing] = useState<{ session: Session; exerciseId: string; opener: HTMLElement } | null>(null);
  const selectRef = useRef<HTMLSelectElement>(null);
  const chartRef = useRef<HTMLDivElement>(null);
  const openedRow = useRef<number | null>(null);
  const recentRows = () => [...chartRef.current!.querySelectorAll<HTMLElement>('button.recent-row')];

  const openSession = (session: Session, exerciseId: string, opener: HTMLElement) => {
    openedRow.current = recentRows().indexOf(opener);
    setEditing({ session, exerciseId, opener });
  };

  useEffect(() => {
    const index = openedRow.current;
    if (editing || index === null) return;
    openedRow.current = null;
    if (document.activeElement !== document.body) return;
    const rows = recentRows();
    (rows[Math.min(index, rows.length - 1)] ?? selectRef.current)?.focus();
  }, [editing]);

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
      </>
    );
  }

  const day = days.find(d => d.exercises.some(ex => optionValue(d, ex) === selected)) ?? days[0];
  const exercise = day.exercises.find(ex => optionValue(day, ex) === selected) ?? day.exercises[0];

  const editor = () => {
    const { session, exerciseId, opener } = editing!;
    const sessionPlan = plans.find(p => p.id === session.planId) ?? { id: session.planId ?? '', name: '', days: [] };
    const logged = sessionPlan.days.flatMap(d => d.exercises).find(ex => ex.id === exerciseId);
    return (
      <SessionEditor
        plan={sessionPlan}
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
          aria-label={t.progress.exercise}
          value={optionValue(day, exercise)}
          onChange={(e) => setSelected(e.target.value)}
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
      {editing && editor()}
    </>
  );
};
