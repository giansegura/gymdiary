import type { Exercise } from '../lib/types.ts';
import type { ChangedExercise, DayDiff, ExerciseField, PlanDiff } from '../lib/planImport.ts';
import { useEffect } from 'react';
import { useLocale } from '../i18n/context.ts';
import type { Messages } from '../i18n/messages.ts';
import { formatRest } from '../lib/format.ts';
import { restOf } from '../lib/plan.ts';
import { Icon } from './Icon.tsx';

type Kind = 'added' | 'removed' | null;

type Item = { key: string; name: string; text: string; kind: Kind };

const volume = (ex: Exercise) => `${ex.sets}×${ex.reps}`;

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

const count = (diff: PlanDiff, pick: (day: DayDiff) => number) => diff.days.reduce((sum, day) => sum + pick(day), 0);

const isVisible = (day: DayDiff, items: Item[]) => day.status !== 'kept' || day.renamedFrom !== null || day.reordered || items.length > 0;

type Texts = Messages['planImport'];

const yesNo = (value: boolean | undefined, p: Texts) => (value ? p.yes : p.no);

const supersetText = (p: Texts, and: string, names: string[] = []) =>
  (names.length > 0 ? p.superset(names.join(` ${and} `)) : p.noSuperset);

const fieldText = (field: ExerciseField, { before, exercise, supersetWith }: ChangedExercise, p: Texts, and: string) => ({
  name: p.before(before.name),
  volume: `${volume(before)} → ${volume(exercise)}`,
  allowBW: p.bodyWeight(yesNo(before.allowBW, p), yesNo(exercise.allowBW, p)),
  rest: p.rest(formatRest(restOf(before)), formatRest(restOf(exercise))),
  superset: supersetText(p, and, supersetWith),
  notes: p.notesChanged,
})[field];

const changeText = (change: ChangedExercise, p: Texts, and: string) => {
  const parts = change.fields.map(field => fieldText(field, change, p, and));
  if (change.movedFrom !== null) parts.push(p.movedFrom(change.movedFrom || p.unnamedQuoted));
  return capitalize(parts.join(' · '));
};

const dayStatus = (day: DayDiff, p: Texts): { text: string; kind: Kind } | null => {
  if (day.status === 'added') return { text: p.newDay, kind: 'added' };
  if (day.status === 'removed') return { text: p.removedDay, kind: 'removed' };
  if (day.renamedFrom !== null) return { text: p.dayBefore(day.renamedFrom || p.unnamed), kind: null };
  return null;
};

const dayItems = (day: DayDiff, p: Texts, and: string): Item[] => [
  ...day.added.map((e): Item => ({ key: `added-${e.id}`, name: e.name, text: p.newExercise(volume(e)), kind: 'added' })),
  ...day.removed.map((e): Item => ({ key: `removed-${e.id}`, name: e.name, text: p.removedExercise, kind: 'removed' })),
  ...day.changed.map((c): Item => ({ key: `changed-${c.exercise.id}`, name: c.exercise.name, text: changeText(c, p, and), kind: null })),
];

const planLines = (diff: PlanDiff, p: Texts) => [
  ...(diff.name ? [p.planName(diff.name.from, diff.name.to)] : []),
  ...(diff.daysReordered ? [p.daysReordered] : []),
];

type SummaryRow = [number, (n: number) => string];

const summary = (diff: PlanDiff, p: Texts) => ([
  [count(diff, d => (d.status === 'added' ? 1 : 0)), p.summaryNewDays],
  [count(diff, d => (d.status === 'removed' ? 1 : 0)), p.summaryRemovedDays],
  [count(diff, d => d.added.length), p.summaryNewExercises],
  [count(diff, d => d.removed.length), p.summaryRemovedExercises],
  [count(diff, d => d.changed.length), p.summaryChanged],
] satisfies SummaryRow[]).filter(([n]) => n > 0).map(([n, text]) => text(n)).join(' · ');

type Props = { planName: string; diff: PlanDiff; onApply: () => void; onCancel: () => void };

export const PlanImport = ({ planName, diff, onApply, onCancel }: Props) => {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const { t } = useLocale();
  const p = t.planImport;
  const and = t.common.and;
  const general = planLines(diff, p);
  const overview = summary(diff, p);
  const days = diff.days
    .map(day => ({ day, items: dayItems(day, p, and) }))
    .filter(({ day, items }) => isVisible(day, items));

  return (
    <div className="import">
      <header className="page-top">
        <button className="back-btn" onClick={onCancel}>
          <Icon name="back" size={20} />
          {p.back}
        </button>
      </header>
      <h1 className="page-title">{p.title}</h1>
      <p className="import-plan">{planName}</p>
      {overview && <p className="import-summary">{overview}</p>}
      {general.length > 0 && (
        <ul className="import-general">
          {general.map(text => <li key={text}>{text}</li>)}
        </ul>
      )}
      {days.map(({ day, items }) => {
        const status = dayStatus(day, p);
        return (
          <section key={day.id} className="import-day">
            <h2 className="import-day-title">{day.label || t.common.unnamed}</h2>
            {status && <p className={`import-day-status${status.kind ? ` ${status.kind}` : ''}`}>{status.text}</p>}
            {day.status === 'removed' && <p className="import-note">{p.dayRemovedNote}</p>}
            {day.reordered && <p className="import-note">{p.exercisesReordered}</p>}
            {items.length > 0 && (
              <ul className="import-items">
                {items.map(item => (
                  <li key={item.key} className={`import-item${item.kind ? ` ${item.kind}` : ''}`}>
                    {item.kind === 'added' && <Icon name="plus" size={20} strokeWidth={3} />}
                    {item.kind === 'removed' && <Icon name="minus" size={20} strokeWidth={3} />}
                    <span className="import-item-text">
                      <span className="import-item-name">{item.name}</span>
                      <span className="import-item-change">{item.text}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}
      {diff.unchanged > 0 && <p className="import-note end">{p.unchanged(diff.unchanged)}</p>}
      {!diff.hasChanges && <p className="empty-text">{p.noChanges}</p>}
      <footer className="import-foot">
        {diff.hasChanges ? (
          <>
            <button className="btn" onClick={onCancel}>{p.cancel}</button>
            <button className="btn primary grow" onClick={onApply}>{p.apply}</button>
          </>
        ) : (
          <button className="btn" onClick={onCancel}>{p.understood}</button>
        )}
      </footer>
    </div>
  );
};
