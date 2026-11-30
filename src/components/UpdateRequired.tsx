import { useLocale } from '../i18n/context.ts';
import { downloadRawData } from '../lib/rescue.ts';

export const UpdateRequired = () => {
  const { t } = useLocale();

  return (
    <main className="app">
      <div className="crash">
        <h1 className="page-title">{t.update.title}</h1>
        <p className="data-text">{t.update.text}</p>
        <div className="data-actions">
          <button className="btn small" onClick={() => location.reload()}>{t.update.reload}</button>
          <button className="btn small" onClick={downloadRawData}>{t.update.download}</button>
        </div>
      </div>
    </main>
  );
};
