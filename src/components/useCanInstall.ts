import { useSyncExternalStore } from 'react';
import { installPrompt } from '../lib/install.ts';

export const useCanInstall = () => useSyncExternalStore(installPrompt.subscribe, installPrompt.available);
