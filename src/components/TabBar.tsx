import { useLocale } from '../i18n/context.ts';
import { Icon, type IconName } from './Icon.tsx';

export type View = 'home' | 'progress' | 'plans';

const TABS: { view: View; icon: IconName }[] = [
  { view: 'home', icon: 'home' },
  { view: 'progress', icon: 'chart' },
  { view: 'plans', icon: 'list' },
];

type Props = { view: View; onChange: (view: View) => void };

export function TabBar({ view, onChange }: Props) {
  const { t } = useLocale();

  return (
    <nav className="tabbar" aria-label={t.tabs.label}>
      <div className="tabbar-inner">
        {TABS.map(tab => (
          <button
            key={tab.view}
            className={`tab${tab.view === view ? ' on' : ''}`}
            aria-current={tab.view === view ? 'page' : undefined}
            onClick={() => onChange(tab.view)}
          >
            <Icon name={tab.icon} size={24} strokeWidth={2.2} />
            <span>{t.tabs[tab.view]}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
