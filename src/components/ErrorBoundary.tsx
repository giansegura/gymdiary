import { Component, type ContextType, type ReactNode } from 'react';
import { LocaleContext } from '../i18n/context.ts';
import { downloadRawData } from '../lib/rescue.ts';

type Props = { children: ReactNode };

type State = { error: Error | null };

export class ErrorBoundary extends Component<Props, State> {
  static contextType = LocaleContext;

  declare context: ContextType<typeof LocaleContext>;

  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error(error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    const { t } = this.context;
    return (
      <main className="app">
        <div className="crash">
          <h1 className="page-title">{t.crash.title}</h1>
          <p className="data-text">{t.crash.text}</p>
          <div className="data-actions">
            <button className="btn small" onClick={downloadRawData}>{t.crash.download}</button>
            <button className="btn small" onClick={() => location.reload()}>{t.crash.reload}</button>
          </div>
        </div>
      </main>
    );
  }
}
