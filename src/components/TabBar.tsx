import { Icon, type IconName } from './Icon.tsx';

export type View = 'home' | 'progress' | 'plans';

const TABS: { view: View; label: string; icon: IconName }[] = [
  { view: 'home', label: 'Hoy', icon: 'home' },
  { view: 'progress', label: 'Progreso', icon: 'chart' },
  { view: 'plans', label: 'Planes', icon: 'list' },
];

type Props = { view: View; onChange: (view: View) => void };

export function TabBar({ view, onChange }: Props) {
  return (
    <nav className="tabbar" aria-label="Secciones">
      <div className="tabbar-inner">
        {TABS.map(tab => (
          <button
            key={tab.view}
            className={`tab${tab.view === view ? ' on' : ''}`}
            aria-current={tab.view === view ? 'page' : undefined}
            onClick={() => onChange(tab.view)}
          >
            <Icon name={tab.icon} size={24} strokeWidth={2.2} />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
