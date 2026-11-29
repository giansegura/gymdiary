type Props = { msg: string; visible: boolean };

export function Toast({ msg, visible }: Props) {
  return (
    <div className={`toast ${visible ? 'show' : ''}`} role="status" aria-live="polite">
      {msg}
    </div>
  );
}
