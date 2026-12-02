import { NEW_ADDRESS } from '../lib/addresses.ts';
import { BRAND } from './pages.ts';

const PLATES = ['#d7261e', '#1f4fbf', '#f2c230', '#18773f'];

export const ShareImage = ({ headline }: { headline: string }) => (
  <div
    style={{
      width: 1056,
      height: 518,
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      backgroundColor: '#ecebe7',
      color: '#121212',
      paddingTop: 56,
      paddingBottom: 56,
      paddingLeft: 72,
      paddingRight: 72,
    }}
  >
    <div style={{ display: 'flex', fontFamily: 'Big Shoulders Display', fontWeight: 900, fontSize: 44, letterSpacing: 6, textTransform: 'uppercase' }}>
      {BRAND}
    </div>
    <div style={{ display: 'flex', fontFamily: 'Big Shoulders Display', fontWeight: 900, fontSize: 96, lineHeight: 1, textTransform: 'uppercase' }}>
      {headline}
    </div>
    <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', fontFamily: 'Barlow Semi Condensed', fontWeight: 600, fontSize: 34, color: '#55544e' }}>
        {new URL(NEW_ADDRESS.site).host}
      </div>
      <div style={{ display: 'flex' }}>
        {PLATES.map(color => (
          <div key={color} style={{ width: 24, height: 56, marginLeft: 10, backgroundColor: color }} />
        ))}
      </div>
    </div>
  </div>
);
