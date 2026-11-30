import type { Plan, Session } from '../lib/types.ts';
import { LOCALE_TAG } from '../i18n/langs.ts';
import { useLocale } from '../i18n/context.ts';
import { formatShortDate } from '../lib/format.ts';
import { allEntries, exerciseEntries } from '../lib/exerciseHistory.ts';
import {
  formatChange,
  formatProgressValue,
  periodAriaLabel,
  periodLabel,
  progressDisplayValue,
  progressSeries,
  recentSessions,
  type Metric,
  type Period,
  type ProgressExercise,
} from '../lib/progress.ts';
import { Icon } from './Icon.tsx';
import { Segmented } from './Segmented.tsx';
import { SetsText } from './SetsText.tsx';

const compact = (value: number, tag: string) => {
  const decimalFormat = new Intl.NumberFormat(tag, { useGrouping: 'always', maximumFractionDigits: 1 });
  const wholeFormat = new Intl.NumberFormat(tag, { useGrouping: 'always', maximumFractionDigits: 0 });
  if (value >= 10_000) return `${decimalFormat.format(value / 1000)}k`;
  return value >= 1000 ? wholeFormat.format(value) : decimalFormat.format(value);
};

const changeClass = (change: number) => {
  if (change > 0) return 'up';
  if (change < 0) return 'down';
  return 'flat';
};

type Props = {
  sessions: Session[];
  plans: Plan[];
  planId: string | undefined;
  exercise: ProgressExercise;
  color: string;
  period: Period;
  metric: Metric;
  onPeriodChange: (period: Period) => void;
  onMetricChange: (metric: Metric) => void;
  level?: 2 | 3;
  onOpenSession?: (session: Session, exerciseId: string, opener: HTMLElement) => void;
  now?: Date;
};

export const ProgressChart = ({
  sessions,
  plans,
  planId,
  exercise,
  color,
  period,
  metric,
  onPeriodChange,
  onMetricChange,
  level = 3,
  onOpenSession,
  now = new Date(),
}: Props) => {
  const locale = useLocale();
  const { t } = locale;
  const Heading = level === 2 ? 'h2' : 'h3';
  const history = allEntries(sessions, plans, planId, exercise);
  const options = { period, metric, now, displayUnit: locale.unit, history };
  const entries = exerciseEntries(sessions, plans, planId, exercise);
  const { unit, empty, periods, current, change, record } = progressSeries(entries, exercise, options);
  const peak = Math.max(...periods.map(p => p.value));
  const text = period === 'week'
    ? { label: t.progress.thisWeek, empty: t.progress.noWorkoutsWeek }
    : { label: t.progress.thisMonth, empty: t.progress.noWorkoutsMonth };
  const recent = recentSessions(entries);
  const tag = LOCALE_TAG[locale.lang];
  const barValue = (value: number) => progressDisplayValue(value, unit, locale, metric);

  return (
    <div className="progress-chart" style={{ '--accent': color }}>
      <div className="progress-controls">
        <Segmented
          label={t.progress.period}
          value={period}
          onChange={onPeriodChange}
          options={[{ value: 'week', label: t.progress.week }, { value: 'month', label: t.progress.month }]}
        />
        <Segmented
          label={t.progress.measure}
          value={metric}
          onChange={onMetricChange}
          options={[
            { value: 'volume', label: t.progress.volume },
            { value: 'max', label: unit === 'kg' ? t.progress.maxWeight : t.progress.bestSet },
          ]}
        />
      </div>
      {empty ? (
        <p className="empty-text">{recent.length > 0 ? t.progress.noReps : t.progress.noData}</p>
      ) : (
        <>
          <div className="stat">
            <p className="kicker">{text.label}</p>
            <p className={`stat-value${current === 0 ? ' none' : ''}`}>
              <span>{current === 0 ? text.empty : formatProgressValue(current, unit, locale, metric)}</span>
            </p>
            {(record || change !== null) && (
              <div className="stat-line">
                {record && <span className="badge">{t.common.record}</span>}
                {change !== null && (
                  <p className={`progress-change ${changeClass(change)}`}>
                    <span>{formatChange(change, locale)}</span>
                    <span className="progress-change-text">{period === 'week' ? t.progress.sinceLastWeek : t.progress.sinceLastMonth}</span>
                  </p>
                )}
              </div>
            )}
          </div>
          <ol className="progress-bars" role="list" aria-label={t.progress.evolution}>
            {periods.map((p, i) => {
              const isCurrent = i === periods.length - 1;
              const value = p.value === 0 ? t.progress.noWorkoutsShort : formatProgressValue(p.value, unit, locale, metric);
              return (
                <li key={p.start.getTime()} className={`progress-bar-item${isCurrent ? ' current' : ''}`}>
                  <span className="sr-only">{`${periodAriaLabel(p.start, period, locale)}: ${value}`}</span>
                  <span className="progress-bar-value" aria-hidden="true">{p.value === 0 ? '' : compact(barValue(p.value), tag)}</span>
                  <span className="progress-bar-track" aria-hidden="true">
                    <span className="progress-bar-fill" style={{ height: `${peak > 0 ? (p.value / peak) * 100 : 0}%` }} />
                  </span>
                  <span className="progress-bar-label" aria-hidden="true">
                    {periodLabel(p.start, periods[i - 1]?.start ?? null, period, locale)}
                  </span>
                </li>
              );
            })}
          </ol>
        </>
      )}
      {recent.length > 0 && (
        <section className="recent">
          <Heading className="kicker">{t.progress.recent}</Heading>
          {onOpenSession && <p className="page-hint">{t.progress.recentHint}</p>}
          {recent.map((entry, i) => {
            const key = `${entry.date}:${i}`;
            const text = (
              <span className="recent-text">
                <span className="recent-date">{formatShortDate(new Date(entry.date), locale)}</span>
                <span className="recent-sets"><SetsText sets={entry.sets} /></span>
              </span>
            );
            if (!onOpenSession) return <div key={key} className="recent-row">{text}</div>;
            return (
              <button
                key={key}
                className="recent-row tappable"
                onClick={(e) => onOpenSession(entry.session, entry.exerciseId, e.currentTarget)}
              >
                {text}
                <Icon name="right" size={18} />
              </button>
            );
          })}
        </section>
      )}
    </div>
  );
};
