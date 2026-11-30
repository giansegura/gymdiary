import { useLocale } from '../i18n/context.ts';

export const OtherWindow = ({ onUseHere }: { onUseHere: () => void }) => {
  const { t } = useLocale();

  return (
    <main className="app">
      <div className="crash">
        <h1 className="page-title">{t.otherWindow.title}</h1>
        <p className="data-text">{t.otherWindow.text}</p>
        <div className="data-actions">
          <button className="btn small" onClick={onUseHere}>{t.otherWindow.useHere}</button>
        </div>
      </div>
    </main>
  );
};
