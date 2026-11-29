import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';

export const AppRoot = () => (
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
