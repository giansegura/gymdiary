import type { Day, Exercise, Plan, Session } from '../lib/types.ts';
import type { Metric, Period } from '../lib/progress.ts';
import { useState } from 'react';
import { useLocale } from '../i18n/context.ts';
import { Icon } from './Icon.tsx';
import { ProgressChart } from './ProgressChart.tsx';

const optionValue = (day: Day, exercise: Exercise) => `${day.id}:${exercise.id}`;

type Props = {
  plan: Plan;
  sessions: Session[];
  period: Period;
  metric: Metric;
  onPeriodChange: (period: Period) => void;
  onMetricChange: (metric: Metric) => void;
};

export const Progress = ({ plan, sessions, period, metric, onPeriodChange, onMetricChange }: Props) => {
  const { t } = useLocale();
  const days = plan.days.filter(d => d.exercises.length > 0);
  const [selected, setSelected] = useState<string | null>(() => (days[0] ? optionValue(days[0], days[0].exercises[0]) : null));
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

  return (
    <>
      {header}
      <div className="select-wrap">
        <select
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
      <ProgressChart
        sessions={sessions}
        planId={plan.id}
        exercise={exercise}
        color={day.color}
        period={period}
        metric={metric}
        onPeriodChange={onPeriodChange}
        onMetricChange={onMetricChange}
      />
    </>
  );
};
