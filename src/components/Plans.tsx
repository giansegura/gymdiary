import type { Plan, Session } from '../lib/types.ts';
import { useCallback, useRef, useState, type ChangeEvent } from 'react';
import { LANGS, LANG_NAMES, appPath, privacyPath } from '../i18n/langs.ts';
import { useLocale } from '../i18n/context.ts';
import { newIssueUrl } from '../lib/addresses.ts';
import { countSessions } from '../lib/session.ts';
import { saveLang } from '../lib/storage.ts';
import { UNITS, type Unit } from '../lib/units.ts';
import { BreakableName } from './BreakableName.tsx';
import { ConfirmSheet } from './ConfirmSheet.tsx';
import { Icon } from './Icon.tsx';
import { Segmented } from './Segmented.tsx';
import { Sheet } from './Sheet.tsx';

type Props = {
  plans: Plan[];
  activePlanId: string;
  sessions: Session[];
  onActivate: (planId: string) => void;
  onEdit: (planId: string) => void;
  onDuplicate: (planId: string) => void;
  onRemove: (planId: string) => void;
  onCreate: () => void;
  onExport: () => void;
  onExportHistory: () => void;
  onImport: (file: File) => void;
  onUnitChange: (unit: Unit) => void;
  onInstall?: () => void;
};

type Target = { plan: Plan; opener: HTMLElement };

export function Plans({
  plans,
  activePlanId,
  sessions,
  onActivate,
  onEdit,
  onDuplicate,
  onRemove,
  onCreate,
  onExport,
  onExportHistory,
  onImport,
  onUnitChange,
  onInstall,
}: Props) {
  const { t, lang, unit } = useLocale();
  const fileInput = useRef<HTMLInputElement>(null);
  const [menu, setMenu] = useState<(Target & { active: boolean }) | null>(null);
  const [removing, setRemoving] = useState<Target | null>(null);
  const closeMenu = useCallback(() => setMenu(null), []);
  const closeRemoving = useCallback(() => setRemoving(null), []);

  const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) onImport(file);
  };

  const planMeta = (plan: Plan) => {
    const exercises = plan.days.reduce((sum, day) => sum + day.exercises.length, 0);
    return t.plans.meta(t.common.days(plan.days.length), t.common.exercises(exercises));
  };

  const removeWarning = (plan: Plan) => {
    const count = countSessions(sessions, { planId: plan.id });
    return count > 0 ? t.plans.removeWarning(count) : undefined;
  };

  return (
    <>
      <header className="page-top">
        <h1 className="page-title">{t.plans.title}</h1>
      </header>
      <div className="plan-cards">
        {plans.map(plan => {
          const active = plan.id === activePlanId;
          return (
            <section key={plan.id} className={`plan-card${active ? ' active' : ''}`} aria-label={plan.name}>
              <div className="plan-card-head">
                <div className="plan-card-text">
                  <h2 className="plan-card-name"><BreakableName name={plan.name} /></h2>
                  <p className="plan-card-meta">{planMeta(plan)}</p>
                </div>
                {active && <span className="badge">{t.plans.active}</span>}
              </div>
              <div className="plan-card-actions">
                {!active && (
                  <button className="btn small solid" aria-label={t.plans.activateLabel(plan.name)} onClick={() => onActivate(plan.id)}>
                    {t.plans.activate}
                  </button>
                )}
                <button className="btn small" aria-label={t.plans.editLabel(plan.name)} onClick={() => onEdit(plan.id)}>{t.plans.edit}</button>
                {active && (
                  <button className="btn small" aria-label={t.plans.duplicateLabel(plan.name)} onClick={() => onDuplicate(plan.id)}>
                    {t.plans.duplicate}
                  </button>
                )}
                <button
                  className="btn small square"
                  aria-label={t.plans.moreLabel(plan.name)}
                  onClick={(e) => setMenu({ plan, active, opener: e.currentTarget })}
                >
                  <Icon name="more" />
                </button>
              </div>
            </section>
          );
        })}
        <button className="btn dashed" onClick={onCreate}>
          <Icon name="plus" size={20} />
          {t.plans.newPlan}
        </button>
      </div>
      <section className="data-section">
        <h2 className="section-title">{t.plans.dataTitle}</h2>
        <p className="data-lead">{t.plans.dataLead}</p>
        <div className="data-actions spaced">
          <a className="btn small" href={privacyPath(lang)}>{t.plans.privacyLink}</a>
        </div>
        <h3 className="data-subtitle">{t.plans.languageTitle}</h3>
        <div className="unit-row">
          <div className="seg" role="group" aria-label={t.plans.languageTitle}>
            {LANGS.map(option => (
              <a
                key={option}
                className={`seg-btn${option === lang ? ' on' : ''}`}
                href={appPath(option)}
                lang={option}
                hrefLang={option}
                aria-current={option === lang ? 'true' : undefined}
                onClick={() => saveLang(option)}
              >
                {LANG_NAMES[option]}
              </a>
            ))}
          </div>
        </div>
        <h3 className="data-subtitle">{t.plans.unitsTitle}</h3>
        <div className="unit-row">
          <Segmented
            label={t.plans.unitsTitle}
            value={unit}
            onChange={onUnitChange}
            options={UNITS.map(option => ({ value: option, label: t.units[option] }))}
          />
        </div>
        <p className="data-text">{t.plans.unitsText}</p>
        {onInstall && (
          <>
            <h3 className="data-subtitle">{t.install.section}</h3>
            <div className="data-actions spaced">
              <button className="btn small" onClick={onInstall}>{t.install.action}</button>
            </div>
          </>
        )}
        <h3 className="data-subtitle">{t.plans.backupTitle}</h3>
        <p className="data-text">{t.plans.backupText}</p>
        <div className="data-actions">
          <button className="btn small" onClick={onExport}>{t.plans.exportBackup}</button>
          <button className="btn small" onClick={() => fileInput.current?.click()}>{t.plans.importBackup}</button>
        </div>
        <h3 className="data-subtitle">{t.plans.historyTitle}</h3>
        <p className="data-text">{t.plans.historyText}</p>
        <div className="data-actions">
          <button className="btn small" onClick={onExportHistory}>{t.plans.exportHistory}</button>
        </div>
        <p className="data-text data-hint">{t.plans.aiHint}</p>
        <h3 className="data-subtitle">{t.feedback.title}</h3>
        <div className="data-actions spaced">
          <a
            className="btn small"
            href={newIssueUrl(t.feedback.issueTitle, t.feedback.issueBody)}
            target="_blank"
            rel="noopener noreferrer"
            aria-describedby="feedback-hint"
          >
            {t.feedback.link}
          </a>
        </div>
        <p id="feedback-hint" className="data-text">{t.feedback.appText}</p>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          hidden
          onChange={handleFile}
        />
      </section>
      {menu && (
        <Sheet labelledBy="plan-menu-title" opener={menu.opener} onClose={closeMenu}>
          <div className="sheet-head">
            <h2 id="plan-menu-title" className="sheet-title">{menu.plan.name}</h2>
            <button className="round-btn" aria-label={t.common.close} autoFocus onClick={closeMenu}>
              <Icon name="close" size={20} />
            </button>
          </div>
          <div className="sheet-actions stacked">
            {!menu.active && (
              <button
                className="btn"
                onClick={() => {
                  onDuplicate(menu.plan.id);
                  closeMenu();
                }}
              >
                {t.plans.duplicatePlan}
              </button>
            )}
            <button
              className="btn danger"
              disabled={plans.length === 1}
              onClick={() => {
                setRemoving({ plan: menu.plan, opener: menu.opener });
                closeMenu();
              }}
            >
              {t.plans.deletePlan}
            </button>
            {plans.length === 1 && <p className="sheet-hint">{t.plans.onlyPlan}</p>}
          </div>
        </Sheet>
      )}
      {removing && (
        <ConfirmSheet
          title={t.plans.deleteTitle(removing.plan.name)}
          text={removeWarning(removing.plan)}
          confirmLabel={t.plans.deletePlan}
          danger
          opener={removing.opener}
          onConfirm={() => {
            onRemove(removing.plan.id);
            closeRemoving();
          }}
          onCancel={closeRemoving}
        />
      )}
    </>
  );
}
