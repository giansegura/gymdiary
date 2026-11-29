import type { Exercise, Plan, Session, SetEntry } from '../lib/types.ts';
import { useState } from 'react';
import { useLocale } from '../i18n/context.ts';
import { formatShortDate } from '../lib/format.ts';
import { deletedDay } from '../lib/history.ts';
import { correctSession, editableSets, workoutTotals } from '../lib/session.ts';
import { toFieldWeight } from '../lib/units.ts';
import { ConfirmSheet } from './ConfirmSheet.tsx';
import { Icon } from './Icon.tsx';
import { SetRow } from './SetRow.tsx';
import { Sheet } from './Sheet.tsx';
import { useTapGuard } from './useTapGuard.ts';

type Props = {
  plan: Plan;
  session: Session;
  exercise: Exercise;
  color: string;
  opener?: HTMLElement | null;
  onSave: (next: Session) => Promise<boolean>;
  onDelete: () => Promise<boolean>;
  onClose: () => void;
};

export const SessionEditor = ({ plan, session, exercise, color, opener, onSave, onDelete, onClose }: Props) => {
  const locale = useLocale();
  const { t, unit } = locale;
  const [original] = useState(() => editableSets(session, exercise.id));
  const [draft, setDraft] = useState(original);
  const [confirming, setConfirming] = useState(false);
  const [returning, guardReturn] = useTapGuard(false);
  const day = plan.days.find(d => d.id === session.dayId);
  const dayLabel = day?.label ?? deletedDay(locale).label;
  const when = formatShortDate(new Date(session.date), locale);
  const totals = workoutTotals(session.exercises);
  const exercises = t.common.exercises(totals.exercises);
  const sets = t.common.sets(totals.sets);
  const numbers = Object.keys(draft).map(Number).sort((a, b) => a - b);
  const offersBodyWeight = (n: number) => !!exercise.allowBW || original[n].weight === 'PC';

  const change = (n: number, patch: SetEntry) => setDraft(prev => ({ ...prev, [n]: { ...prev[n], ...patch } }));

  const looksUnchanged = (typed: string, stored: string | undefined) => {
    const shown = toFieldWeight(stored, unit);
    return stored !== 'PC' && shown !== '' && toFieldWeight(typed, unit) === shown;
  };

  const saveField = (n: number, field: 'weight' | 'reps', value: string) => {
    const stored = original[n].weight;
    change(n, { [field]: field === 'weight' && looksUnchanged(value, stored) ? stored : value });
  };

  const save = async () => {
    const next = correctSession(session, exercise.id, draft);
    if (next === session) {
      onClose();
      return;
    }
    if (workoutTotals(next.exercises).sets === 0) {
      setConfirming(true);
      return;
    }
    if (await onSave(next)) onClose();
  };

  const remove = async () => {
    if (await onDelete()) onClose();
  };

  const cancelRemove = () => {
    guardReturn();
    setConfirming(false);
  };

  if (confirming) {
    return (
      <ConfirmSheet
        title={t.editSession.removeTitle}
        text={t.editSession.removeText(when, dayLabel, exercises, sets)}
        confirmLabel={t.editSession.removeConfirm}
        danger
        opener={opener}
        onConfirm={remove}
        onCancel={cancelRemove}
      />
    );
  }

  return (
    <Sheet labelledBy="edit-session-title" opener={opener} guarded={returning} onClose={onClose}>
      <div className="sheet-head">
        <div className="sheet-heading">
          <p className="kicker">{when} · {dayLabel}</p>
          <h2 id="edit-session-title" className="sheet-title">{exercise.name}</h2>
        </div>
        <button className="round-btn big" aria-label={t.common.close} autoFocus onClick={onClose}>
          <Icon name="close" size={20} />
        </button>
      </div>
      <p className="sheet-hint">{t.editSession.hint}</p>
      <div
        className={`sets edit-sets${numbers.some(offersBodyWeight) ? ' with-bw' : ''}`}
        style={{ '--accent': day?.color ?? color }}
      >
        <div className="sets-head" aria-hidden="true">
          <span />
          <span>{unit}</span>
          <span>{t.setTable.reps}</span>
          <span />
        </div>
        {numbers.map(n => (
          <SetRow
            key={n}
            name={exercise.name}
            target={exercise.reps}
            n={n}
            set={draft[n]}
            offerBodyWeight={offersBodyWeight(n)}
            onSaveField={(field, value) => saveField(n, field, value)}
            onTogglePC={() => change(n, { weight: draft[n].weight === 'PC' ? '' : 'PC' })}
            onToggleDone={() => change(n, { done: !draft[n].done })}
          />
        ))}
      </div>
      <div className="sheet-actions stacked">
        <button className="btn primary" onClick={save}>{t.editSession.save}</button>
        <button className="btn quiet danger-text delete-all" onClick={() => setConfirming(true)}>
          {t.editSession.remove(exercises, sets)}
        </button>
      </div>
    </Sheet>
  );
};
