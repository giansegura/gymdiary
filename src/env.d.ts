/// <reference types="astro/client" />
import 'react';
import type { InstallPromptEvent } from './lib/install.ts';

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
    repsInstallPrompt?: InstallPromptEvent;
    gymdiaryMove?: string;
    gymdiaryRoutine?: string;
  }
  interface WindowEventMap {
    beforeinstallprompt: InstallPromptEvent;
  }
  interface Navigator {
    standalone?: boolean;
  }
}

declare module 'react' {
  interface CSSProperties {
    [key: `--${string}`]: string | number | undefined;
  }
}
