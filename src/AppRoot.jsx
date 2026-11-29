import App from './App.jsx';
import { ErrorBoundary } from './components/ErrorBoundary.jsx';

export const AppRoot = () => (
  <ErrorBoundary>
    <App />
  </ErrorBoundary>
);
