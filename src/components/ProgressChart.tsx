import type { Plan, Session } from '../lib/types.ts';
import { LOCALE_TAG } from '../i18n/langs.ts';
import { useLocale } from '../i18n/context.ts';
import { formatSavedDate, formatShortDate } from '../lib/format.ts';
import { allEntries, exerciseEntries } from '../lib/exerciseHistory.ts';
import {
  formatDifference,
  formatProgressValue,
  lastWorkout,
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
  const entries = exerciseEntries(sessions, plans, planId, exercise);
  const { unit, empty, periods } = progressSeries(entries, exercise, { period, metric, now });
  const last = lastWorkout(entries, exercise, { metric, displayUnit: locale.unit, history });
  const difference = last?.previous != null ? formatDifference(last.value, last.previous, unit, locale, metric) : null;
  const weighted = unit === 'kg' || (empty && unit !== 's');
  const peak = Math.max(...periods.map(p => p.value));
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
            { value: 'max', label: weighted ? t.progress.maxWeight : t.progress.bestSet },
          ]}
        />
      </div>
      {empty ? (
        <p className="empty-text">{recent.length > 0 ? t.progress.noReps : t.progress.noData}</p>
      ) : (
        <>
          {last && (
            <div className="stat">
              <p className="kicker">{t.progress.lastTime(formatSavedDate(new Date(last.date), now, locale))}</p>
              <p className="stat-value">
                <span>{formatProgressValue(last.value, unit, locale, metric)}</span>
              </p>
              {(last.record || difference) && (
                <div className="stat-line">
                  {last.record && <span className="badge">{t.common.record}</span>}
                  {difference && (difference.text ? (
                    <p className={`progress-change ${difference.trend}`}>
                      <span>{difference.text}</span>
                      <span className="progress-change-text">{t.progress.sinceLastTime}</span>
                    </p>
                  ) : (
                    <p className="progress-change flat"><span>{t.progress.sameAsLastTime}</span></p>
                  ))}
                </div>
              )}
            </div>
          )}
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
