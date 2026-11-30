import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { OneWindow } from './components/OneWindow.tsx';
import { LocaleContext } from './i18n/context.ts';
import type { Lang } from './i18n/langs.ts';
import { messages } from './i18n/messages.ts';

type Props = { lang: Lang };

export const AppRoot = ({ lang }: Props) => (
  <LocaleContext.Provider value={{ lang, unit: 'kg', t: messages[lang] }}>
    <ErrorBoundary>
      <OneWindow>
        <App lang={lang} />
      </OneWindow>
    </ErrorBoundary>
  </LocaleContext.Provider>
);
