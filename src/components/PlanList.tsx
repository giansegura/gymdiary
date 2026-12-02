import type { Day } from '../lib/types.ts';
import { useRef, type ChangeEvent } from 'react';
import { useLocale } from '../i18n/context.ts';
import { Icon } from './Icon.tsx';

type Props = {
  plan: Day[];
  planName: string;
  backLabel?: string;
  onBack: () => void;
  onRename: (name: string) => void;
  onOpenDay: (dayId: string) => void;
  onAdd: () => void;
  onMove: (dayId: string, delta: number) => void;
  onExportPlan: () => void;
  onImportPlan: (file: File) => void;
};

export function PlanList({
  plan,
  planName,
  backLabel,
  onBack,
  onRename,
  onOpenDay,
  onAdd,
  onMove,
  onExportPlan,
  onImportPlan,
}: Props) {
  const { t } = useLocale();
  const fileInput = useRef<HTMLInputElement>(null);

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) onImportPlan(file);
  };

  return (
    <>
      <header className="page-top">
        <button className="back-btn" onClick={onBack}>
          <Icon name="back" size={20} />
          {backLabel ?? t.planList.back}
        </button>
      </header>
      <h1 className="sr-only">{t.planList.title}</h1>
      <div className="field">
        <label className="field-label" htmlFor="plan-name">{t.planList.nameLabel}</label>
        <input
          id="plan-name"
          className="field-input"
          value={planName}
          placeholder={t.planList.namePlaceholder}
          onInput={(e) => onRename(e.currentTarget.value)}
          onChange={() => {}}
        />
      </div>
      <h2 className="kicker list-title">{t.planList.days}</h2>
      {plan.length === 0 ? (
        <p className="empty-text">{t.planList.noDays}</p>
      ) : (
        <div className="edit-list">
          {plan.map((day, i) => (
            <div key={day.id} className="edit-row">
              <button className="edit-row-main" onClick={() => onOpenDay(day.id)}>
                <span className="dot big" style={{ background: day.color }} />
                <span className="edit-row-text">
                  <span className="edit-row-title">{day.label || t.common.unnamed}</span>
                  <span className="edit-row-meta">{t.common.exercises(day.exercises.length)}</span>
                </span>
              </button>
              <button
                className="move-btn"
                aria-label={t.planList.up(day.label)}
                disabled={i === 0}
                onClick={() => onMove(day.id, -1)}
              >
                <Icon name="up" />
              </button>
              <button
                className="move-btn"
                aria-label={t.planList.down(day.label)}
                disabled={i === plan.length - 1}
                onClick={() => onMove(day.id, 1)}
              >
                <Icon name="down" />
              </button>
            </div>
          ))}
        </div>
      )}
      <button className="btn dashed" onClick={onAdd}>
        <Icon name="plus" size={20} />
        {t.planList.add}
      </button>
      <section className="data-section">
        <h2 className="section-title">{t.planList.aiTitle}</h2>
        <p className="data-text">{t.planList.aiText}</p>
        <div className="data-actions">
          <button className="btn small" onClick={onExportPlan}>{t.planList.exportPlan}</button>
          <button className="btn small" onClick={() => fileInput.current?.click()}>{t.planList.importPlan}</button>
        </div>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json,.txt,text/plain"
          hidden
          onChange={handleFile}
        />
      </section>
    </>
  );
}
