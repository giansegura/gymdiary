import type { Day, Exercise, Session } from '../lib/types.ts';
import { useCallback, useState } from 'react';
import { PALETTE } from '../lib/plan.ts';
import { countSessions } from '../lib/session.ts';
import { useLocale } from '../i18n/context.ts';
import { groupExercises } from '../lib/superset.ts';
import { ConfirmSheet } from './ConfirmSheet.tsx';
import { Icon } from './Icon.tsx';

type Props = {
  day: Day;
  planId: string;
  planName: string;
  sessions: Session[];
  onBack: () => void;
  onUpdateDay: (patch: Partial<Day>) => void;
  onAddExercise: () => void;
  onOpenExercise: (exerciseId: string) => void;
  onMoveExercise: (exerciseId: string, delta: number) => void;
  onRemoveDay: () => void;
};

export function PlanDay({
  day,
  planId,
  planName,
  sessions,
  onBack,
  onUpdateDay,
  onAddExercise,
  onOpenExercise,
  onMoveExercise,
  onRemoveDay,
}: Props) {
  const { t } = useLocale();
  const [removeOpener, setRemoveOpener] = useState<HTMLElement | null>(null);
  const closeRemove = useCallback(() => setRemoveOpener(null), []);
  const last = day.exercises.length - 1;

  const removeWarning = () => {
    const count = countSessions(sessions, { planId, dayId: day.id });
    return count > 0 ? t.planDay.removeWarning(count) : undefined;
  };

  const row = (ex: Exercise) => {
    const index = day.exercises.findIndex(e => e.id === ex.id);
    const name = ex.name || t.common.unnamed;
    return (
      <div key={ex.id} className="edit-row">
        <button className="edit-row-main" aria-label={t.planDay.edit(name)} onClick={() => onOpenExercise(ex.id)}>
          <span className="edit-row-num">{index + 1}</span>
          <span className="edit-row-text">
            <span className="edit-row-title">{name}</span>
            <span className="edit-row-meta">{ex.sets} × {ex.reps || '—'}</span>
          </span>
        </button>
        <button
          className="move-btn"
          aria-label={t.planDay.up(name)}
          disabled={index === 0}
          onClick={() => onMoveExercise(ex.id, -1)}
        >
          <Icon name="up" />
        </button>
        <button
          className="move-btn"
          aria-label={t.planDay.down(name)}
          disabled={index === last}
          onClick={() => onMoveExercise(ex.id, 1)}
        >
          <Icon name="down" />
        </button>
      </div>
    );
  };

  return (
    <>
      <header className="page-top">
        <button className="back-btn" onClick={onBack}>
          <Icon name="back" size={20} />
          {planName || t.planDay.backFallback}
        </button>
      </header>
      <h1 className="sr-only">{t.planDay.title}</h1>
      <div className="field">
        <label className="field-label" htmlFor="day-label">{t.planDay.nameLabel}</label>
        <input
          id="day-label"
          className="field-input"
          value={day.label}
          placeholder={t.planDay.namePlaceholder}
          onInput={(e) => onUpdateDay({ label: e.currentTarget.value })}
          onChange={() => {}}
        />
      </div>
      <div className="field">
        <span id="day-color" className="field-label">{t.planDay.color}</span>
        <div className="color-row" role="group" aria-labelledby="day-color">
          {PALETTE.map((c, i) => (
            <button
              key={c}
              className={`color-chip${day.color === c ? ' on' : ''}`}
              aria-label={t.planDay.colorNames[i] ?? t.planDay.colorFallback(c)}
              aria-pressed={day.color === c}
              onClick={() => onUpdateDay({ color: c })}
            >
              <span style={{ background: c }} />
            </button>
          ))}
        </div>
      </div>
      <h2 className="kicker list-title">{t.planDay.exercises}</h2>
      {day.exercises.length === 0 ? (
        <p className="empty-text">{t.planDay.noExercises}</p>
      ) : (
        <div className="edit-list">
          {groupExercises(day.exercises).map(group => (group.superset ? (
            <div key={group.exercises[0].id} className="edit-superset">
              <span className="kicker">{t.planDay.superset}</span>
              {group.exercises.map(row)}
            </div>
          ) : row(group.exercises[0])))}
        </div>
      )}
      <button className="btn dashed" onClick={onAddExercise}>
        <Icon name="plus" size={20} />
        {t.planDay.addExercise}
      </button>
      <button className="btn quiet danger-text" onClick={(e) => setRemoveOpener(e.currentTarget)}>{t.planDay.remove}</button>
      {removeOpener && (
        <ConfirmSheet
          title={t.planDay.deleteTitle(day.label || t.planDay.thisDay)}
          text={removeWarning()}
          confirmLabel={t.planDay.deleteConfirm}
          danger
          opener={removeOpener}
          onConfirm={onRemoveDay}
          onCancel={closeRemove}
        />
      )}
    </>
  );
}
