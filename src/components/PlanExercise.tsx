import type { Day, Exercise } from '../lib/types.ts';
import { useCallback, useState } from 'react';
import { formatRest } from '../lib/format.ts';
import { MAX_REST, MAX_SETS, MIN_REST, parseSets, restOf, stepRest } from '../lib/plan.ts';
import { useLocale } from '../i18n/context.ts';
import { supersetPartners } from '../lib/superset.ts';
import { ConfirmSheet } from './ConfirmSheet.tsx';
import { Icon } from './Icon.tsx';

type SetsInputProps = { id: string; exercise: Exercise; onChange: (sets: number) => void };

const SetsInput = ({ id, exercise, onChange }: SetsInputProps) => {
  const { t } = useLocale();
  const [draft, setDraft] = useState<string | null>(null);

  const onInput = (value: string) => {
    setDraft(value);
    const sets = parseSets(value);
    if (sets !== null && sets !== exercise.sets) onChange(sets);
  };

  return (
    <input
      id={id}
      className="mini-stepper-input"
      type="number"
      inputMode="numeric"
      min="1"
      max={MAX_SETS}
      aria-label={t.planExercise.setsOf(exercise.name || t.planExercise.exerciseFallback)}
      value={draft ?? exercise.sets}
      onInput={(e) => onInput(e.currentTarget.value)}
      onChange={() => {}}
      onBlur={() => setDraft(null)}
    />
  );
};

type Props = {
  day: Day;
  exercise: Exercise;
  onBack: () => void;
  onUpdate: (patch: Partial<Exercise>) => void;
  onLink: (partnerId: string | null) => void;
  onRemove: () => void;
};

export function PlanExercise({ day, exercise, onBack, onUpdate, onLink, onRemove }: Props) {
  const { t } = useLocale();
  const [removeOpener, setRemoveOpener] = useState<HTMLElement | null>(null);
  const closeRemove = useCallback(() => setRemoveOpener(null), []);
  const name = exercise.name || t.planExercise.exerciseFallback;
  const rest = restOf(exercise);
  const others = day.exercises.filter(e => e.id !== exercise.id);
  const partner = supersetPartners(day.exercises, exercise.id)[0];

  return (
    <>
      <header className="page-top">
        <button className="back-btn" onClick={onBack}>
          <Icon name="back" size={20} />
          {day.label || t.planExercise.backFallback}
        </button>
      </header>
      <h1 className="sr-only">{t.planExercise.title}</h1>
      <div className="field">
        <label className="field-label" htmlFor="ex-name">{t.planExercise.nameLabel}</label>
        <input
          id="ex-name"
          className="field-input"
          value={exercise.name}
          placeholder={t.planExercise.namePlaceholder}
          autoFocus={!exercise.name}
          onInput={(e) => onUpdate({ name: e.currentTarget.value })}
          onChange={() => {}}
        />
      </div>
      <div className="field-pair">
        <div className="field">
          <label className="field-label" htmlFor="ex-sets">{t.planExercise.setsLabel}</label>
          <div className="mini-stepper">
            <button
              className="mini-stepper-btn"
              aria-label={t.planExercise.fewerSets}
              disabled={exercise.sets <= 1}
              onClick={() => onUpdate({ sets: exercise.sets - 1 })}
            >
              <Icon name="minus" size={20} strokeWidth={3} />
            </button>
            <SetsInput id="ex-sets" exercise={exercise} onChange={(sets) => onUpdate({ sets })} />
            <button
              className="mini-stepper-btn"
              aria-label={t.planExercise.moreSets}
              disabled={exercise.sets >= MAX_SETS}
              onClick={() => onUpdate({ sets: exercise.sets + 1 })}
            >
              <Icon name="plus" size={20} strokeWidth={3} />
            </button>
          </div>
        </div>
        <div className="field">
          <label className="field-label" htmlFor="ex-reps">{t.planExercise.repsLabel}</label>
          <input
            id="ex-reps"
            className="field-input"
            value={exercise.reps}
            placeholder={t.planExercise.repsPlaceholder}
            aria-label={t.planExercise.repsOf(name)}
            onInput={(e) => onUpdate({ reps: e.currentTarget.value })}
            onChange={() => {}}
          />
        </div>
      </div>
      <div className="switch-row">
        <span id="ex-bw">{t.planExercise.allowBodyWeight}</span>
        <button
          className={`switch${exercise.allowBW ? ' on' : ''}`}
          role="switch"
          aria-checked={!!exercise.allowBW}
          aria-labelledby="ex-bw"
          onClick={() => onUpdate({ allowBW: !exercise.allowBW })}
        >
          <span className="switch-knob" />
        </button>
      </div>
      <div className="field">
        <span id="ex-rest" className="field-label">{t.planExercise.restLabel}</span>
        <div className="mini-stepper wide" role="group" aria-labelledby="ex-rest">
          <button
            className="mini-stepper-btn"
            aria-label={t.planExercise.lessRest}
            disabled={rest <= MIN_REST}
            onClick={() => onUpdate({ rest: stepRest(rest, -1) })}
          >
            <Icon name="minus" size={20} strokeWidth={3} />
          </button>
          <output className="mini-stepper-value" aria-live="polite">{formatRest(rest)}</output>
          <button
            className="mini-stepper-btn"
            aria-label={t.planExercise.moreRest}
            disabled={rest >= MAX_REST}
            onClick={() => onUpdate({ rest: stepRest(rest, 1) })}
          >
            <Icon name="plus" size={20} strokeWidth={3} />
          </button>
        </div>
        <p className="field-hint">{t.planExercise.restHint}</p>
      </div>
      <div className="field">
        <label className="field-label" htmlFor="ex-superset">{t.planExercise.supersetWith}</label>
        <div className="select-wrap">
          <select
            id="ex-superset"
            className="select"
            value={partner?.id ?? ''}
            disabled={others.length === 0}
            onChange={(e) => onLink(e.target.value || null)}
          >
            <option value="">{t.planExercise.none}</option>
            {others.map(other => (
              <option key={other.id} value={other.id}>{other.name || t.common.unnamed}</option>
            ))}
          </select>
          <Icon name="down" size={18} />
        </div>
        <p className="field-hint">{t.planExercise.supersetHint}</p>
      </div>
      <div className="field">
        <label className="field-label" htmlFor="ex-notes">{t.planExercise.notes}</label>
        <textarea
          id="ex-notes"
          className="field-input field-textarea"
          rows={4}
          value={exercise.notes ?? ''}
          placeholder={t.planExercise.notesPlaceholder}
          onInput={(e) => onUpdate({ notes: e.currentTarget.value })}
          onChange={() => {}}
        />
      </div>
      <button className="btn quiet danger-text" onClick={(e) => setRemoveOpener(e.currentTarget)}>{t.planExercise.remove}</button>
      {removeOpener && (
        <ConfirmSheet
          title={t.planExercise.deleteTitle(exercise.name || t.planExercise.thisExercise)}
          text={t.planExercise.deleteText}
          confirmLabel={t.planExercise.remove}
          danger
          opener={removeOpener}
          onConfirm={onRemove}
          onCancel={closeRemove}
        />
      )}
    </>
  );
}
