import { useLocale } from '../i18n/context.ts';
import type { Unit } from '../lib/units.ts';
import { Sheet } from './Sheet.tsx';

const stay = () => {};

type Props = { onPick: (unit: Unit) => void };

export const UnitSheet = ({ onPick }: Props) => {
  const { t } = useLocale();

  return (
    <Sheet labelledBy="unit-title" describedBy="unit-text" onClose={stay}>
      <h2 id="unit-title" className="sheet-title">{t.units.sheetTitle}</h2>
      <p id="unit-text" className="sheet-text">{t.units.sheetText}</p>
      <div className="sheet-actions stacked">
        <button className="btn primary" autoFocus onClick={() => onPick('kg')}>{t.units.kilograms}</button>
        <button className="btn primary" onClick={() => onPick('lb')}>{t.units.pounds}</button>
      </div>
    </Sheet>
  );
};
