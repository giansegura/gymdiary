import { useRef, type ChangeEvent, type ReactNode } from 'react';
import { routineOrder, routinePlan, recommendedRoutine, type RoutineId } from '../data/routines.ts';
import { useLocale } from '../i18n/context.ts';
import { BreakableName } from './BreakableName.tsx';
import { Icon } from './Icon.tsx';
import { Segmented } from './Segmented.tsx';

const DAY_OPTIONS = [2, 3, 4, 5, 6].map(n => ({ value: String(n), label: String(n) }));

type Props = {
  from: 'first' | 'plans';
  days: number;
  onDaysChange: (days: number) => void;
  notice?: ReactNode;
  onUse: (id: RoutineId) => void;
  onView: (id: RoutineId) => void;
  onCreate: () => void;
  onImport?: (file: File) => void;
  onBack?: () => void;
};

export const Routines = ({ from, days, onDaysChange, notice, onUse, onView, onCreate, onImport, onBack }: Props) => {
  const { t, lang } = useLocale();
  const fileInput = useRef<HTMLInputElement>(null);
  const first = from === 'first';
  const recommended = recommendedRoutine(days);

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) onImport?.(file);
  };

  return (
    <>
      {first ? (
        <header className="home-top routines-top">
          <p className="brand" translate="no">{t.meta.appTitle}</p>
        </header>
      ) : (
        <header className="page-top">
          <button className="back-btn" onClick={onBack}>
            <Icon name="back" size={20} />
            {t.planList.back}
          </button>
        </header>
      )}
      {first && notice}
      {first && <p className="intro-line">{t.routines.intro}</p>}
      <h1 className="sheet-title">{t.routines.title}</h1>
      <p className="page-hint">{t.routines.hint}</p>
      <div className="days-row">
        <Segmented
          label={t.routines.daysLabel}
          options={DAY_OPTIONS}
          value={String(days)}
          onChange={value => onDaysChange(Number(value))}
        />
      </div>
      <div className="plan-cards routine-cards">
        {routineOrder(days).map(id => {
          const plan = routinePlan(id, lang);
          const isRecommended = id === recommended;
          return (
            <section key={id} className={`plan-card${isRecommended ? ' active' : ''}`} aria-label={plan.name}>
              <div className="plan-card-head">
                <div className="plan-card-text">
                  <h2 className="plan-card-name"><BreakableName name={plan.name} /></h2>
                  <p className="plan-card-meta">{t.routines.rotating(plan.days.length)}</p>
                  <p className="routine-days">{t.routines.descriptions[id]}</p>
                </div>
                {isRecommended && <span className="badge">{t.routines.recommended}</span>}
              </div>
              <div className="plan-card-actions">
                <button
                  className={`btn small${isRecommended ? ' solid' : ''}`}
                  aria-label={t.routines.useLabel(plan.name)}
                  onClick={() => onUse(id)}
                >
                  {t.routines.use}
                </button>
                <button className="btn small routine-more" aria-label={t.routines.viewLabel(plan.name)} onClick={() => onView(id)}>
                  {t.routines.view}
                </button>
              </div>
            </section>
          );
        })}
      </div>
      <div className="first-actions">
        <button className="btn small" onClick={onCreate}>{t.routines.create}</button>
        {first && (
          <button className="btn small" onClick={() => fileInput.current?.click()}>{t.routines.backup}</button>
        )}
      </div>
      {first && (
        <input ref={fileInput} type="file" accept=".json,application/json" hidden onChange={handleFile} />
      )}
    </>
  );
};
