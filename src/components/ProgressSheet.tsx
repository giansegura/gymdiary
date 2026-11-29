import type { Exercise, Session } from '../lib/types.ts';
import type { Metric, Period } from '../lib/progress.ts';
import { useLocale } from '../i18n/context.ts';
import { ProgressChart } from './ProgressChart.tsx';
import { Sheet } from './Sheet.tsx';

type Props = {
  exercise: Exercise;
  color: string;
  sessions: Session[];
  planId: string | undefined;
  period: Period;
  metric: Metric;
  onPeriodChange: (period: Period) => void;
  onMetricChange: (metric: Metric) => void;
  opener?: HTMLElement | null;
  onClose: () => void;
};

export const ProgressSheet = ({
  exercise,
  color,
  sessions,
  planId,
  period,
  metric,
  onPeriodChange,
  onMetricChange,
  opener,
  onClose,
}: Props) => {
  const { t } = useLocale();

  return (
    <Sheet labelledBy="progress-sheet-title" opener={opener} onClose={onClose}>
      <div className="sheet-head">
        <h2 id="progress-sheet-title" className="sheet-title">{exercise.name}</h2>
        <button className="pill-btn" autoFocus onClick={onClose}>{t.common.close}</button>
      </div>
      <ProgressChart
        sessions={sessions}
        planId={planId}
        exercise={exercise}
        color={color}
        period={period}
        metric={metric}
        onPeriodChange={onPeriodChange}
        onMetricChange={onMetricChange}
      />
    </Sheet>
  );
};
