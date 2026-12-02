import { useEffect } from 'react';
import { useLocale } from '../i18n/context.ts';
import type { Plan } from '../lib/types.ts';
import { BreakableName } from './BreakableName.tsx';
import { Icon } from './Icon.tsx';

type Props = { plan: Plan; onBack: () => void; onUse: () => void };

export const RoutineView = ({ plan, onBack, onUse }: Props) => {
  const { t } = useLocale();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <>
      <header className="page-top">
        <button className="back-btn" onClick={onBack}>
          <Icon name="back" size={20} />
          {t.routines.back}
        </button>
      </header>
      <h1 className="hero-title"><BreakableName name={plan.name} /></h1>
      <p className="hero-meta">{t.routines.detailMeta(t.common.workouts(plan.days.length))}</p>
      {plan.days.map(day => (
        <section key={day.id} className="routine-day">
          <h2 className="upcoming-title">
            <span className="dot big" style={{ background: day.color }} />
            {day.label}
          </h2>
          <ol className="hero-list">
            {day.exercises.map(ex => (
              <li key={ex.id} className="hero-ex">
                <span className="hero-ex-main">
                  <span className="hero-ex-name">{ex.name}</span>
                  <span className="hero-ex-target">{ex.sets} × {ex.reps}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      ))}
      <div className="routine-foot" style={{ '--accent': plan.days[0].color }}>
        <button className="btn primary big" onClick={onUse}>{t.routines.use}</button>
      </div>
    </>
  );
};
