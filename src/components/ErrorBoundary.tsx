import { Component, type ReactNode } from 'react';
import { downloadRawData } from '../lib/rescue.ts';

type Props = { children: ReactNode };

type State = { error: Error | null };

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.error(error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="app">
        <div className="crash">
          <h1 className="page-title">Algo ha fallado</h1>
          <p className="data-text">
            Tus datos siguen en este dispositivo. Descárgalos antes de nada por si hay que recuperarlos.
          </p>
          <div className="data-actions">
            <button className="btn small" onClick={downloadRawData}>Descargar datos</button>
            <button className="btn small" onClick={() => location.reload()}>Recargar</button>
          </div>
        </div>
      </div>
    );
  }
}
