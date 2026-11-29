import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { LocaleContext } from './i18n/context.ts';
import type { Lang } from './i18n/langs.ts';
import { messages } from './i18n/messages.ts';

type Props = { lang: Lang };

export const AppRoot = ({ lang }: Props) => (
  <LocaleContext.Provider value={{ lang, unit: 'kg', t: messages[lang] }}>
    <ErrorBoundary>
      <App lang={lang} />
    </ErrorBoundary>
  </LocaleContext.Provider>
);
