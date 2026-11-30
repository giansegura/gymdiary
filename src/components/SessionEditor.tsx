import type { Exercise, Plan, Session, SetEntry } from '../lib/types.ts';
import { useId, useRef, useState } from 'react';
import { useLocale } from '../i18n/context.ts';
import { formatSavedDate } from '../lib/format.ts';
import { dayName } from '../lib/savedWorkouts.ts';
import { correctSession, editableSets, workoutTotals } from '../lib/session.ts';
import { sameShownWeight } from '../lib/units.ts';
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
  now?: Date;
  onSave: (next: Session) => Promise<boolean>;
  onDelete: () => Promise<boolean>;
  onClose: () => void;
};

export const SessionEditor = ({
  plan,
  session,
  exercise,
  color,
  opener,
  now = new Date(),
  onSave,
  onDelete,
  onClose,
}: Props) => {
  const locale = useLocale();
  const { t, unit } = locale;
  const [original] = useState(() => editableSets(session, exercise.id));
  const [draft, setDraft] = useState(original);
  const [confirming, setConfirming] = useState(false);
  const [returning, guardReturn] = useTapGuard(false);
  const setsRef = useRef<HTMLDivElement>(null);
  const [unreadable, setUnreadable] = useState<Record<number, string>>({});
  const day = plan.days.find(d => d.id === session.dayId);
  const dayLabel = dayName(day, locale);
  const when = formatSavedDate(new Date(session.date), now, locale);
  const totals = workoutTotals(session.exercises);
  const exercises = t.common.exercises(totals.exercises);
  const sets = t.common.sets(totals.sets);
  const numbers = Object.keys(draft).map(Number).sort((a, b) => a - b);
  const offersBodyWeight = (n: number) => !!exercise.allowBW || original[n].weight === 'PC';

  const change = (n: number, patch: SetEntry) => setDraft(prev => ({ ...prev, [n]: { ...prev[n], ...patch } }));

  const blocks = (n: number) => !!draft[n].done && unreadable[n] !== undefined;
  const blocked = numbers.some(blocks);
  const messageId = useId();

  const forgetText = (n: number) => setUnreadable(prev =>
    Object.fromEntries(Object.entries(prev).filter(([key]) => Number(key) !== n)));

  const keepText = (n: number, text: string, before: string | undefined) => {
    setUnreadable(prev => ({ ...prev, [n]: text }));
    change(n, { weight: before });
  };

  const saveField = (n: number, field: 'weight' | 'reps', value: string) => {
    if (field === 'weight') forgetText(n);
    const stored = original[n].weight;
    change(n, { [field]: field === 'weight' && sameShownWeight(value, stored, unit) ? stored : value });
  };

  const togglePC = (n: number) => {
    forgetText(n);
    change(n, { weight: draft[n].weight === 'PC' ? '' : 'PC' });
  };

  const save = async () => {
    if (blocked) {
      setsRef.current!.querySelector<HTMLInputElement>('.set-row.done [aria-invalid="true"]')!.focus();
      return;
    }
    const next = correctSession(session, exercise.id, draft);
    if (next === session) {
      onClose();
      return;
    }
    if (totals.sets > 0 && workoutTotals(next.exercises).sets === 0) {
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
        ref={setsRef}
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
            unreadable={unreadable[n]}
            describedBy={blocks(n) ? messageId : undefined}
            onSaveField={(field, value) => saveField(n, field, value)}
            onUnreadable={(text, before) => keepText(n, text, before)}
            onTogglePC={() => togglePC(n)}
            onToggleDone={() => change(n, { done: !draft[n].done })}
          />
        ))}
      </div>
      <p id={messageId} className="field-message" role="status">{blocked ? t.setTable.notWeight : ''}</p>
      <div className="sheet-actions stacked">
        <button className="btn primary" onClick={save}>{t.editSession.save}</button>
        <button className="btn quiet danger-text delete-all" onClick={() => setConfirming(true)}>
          {t.editSession.remove(exercises, sets)}
        </button>
      </div>
    </Sheet>
  );
};
