import type { Exercise } from '../lib/types.ts';
import { useState, type KeyboardEvent } from 'react';
import { useLocale } from '../i18n/context.ts';
import { Icon } from './Icon.tsx';
import { Sheet } from './Sheet.tsx';

type Props = {
  exercise: Exercise;
  value: string;
  opener?: HTMLElement | null;
  onSave: (exerciseId: string, text: string) => void;
  onClose: () => void;
};

export function ExerciseNoteEditor({ exercise, value, opener, onSave, onClose }: Props) {
  const { t } = useLocale();
  const [text, setText] = useState(value);

  const save = () => {
    onSave(exercise.id, text);
    onClose();
  };

  const onTextKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      save();
    }
  };

  return (
    <Sheet label={t.noteEditor.label(exercise.name)} opener={opener} onClose={onClose}>
      <div className="sheet-head">
        <div className="sheet-heading">
          <span className="kicker">{t.noteEditor.kicker}</span>
          <h2 className="sheet-title">{exercise.name}</h2>
        </div>
        <button className="round-btn" aria-label={t.common.close} onClick={onClose}>
          <Icon name="close" size={20} />
        </button>
      </div>
      <textarea
        className="field-input field-textarea"
        rows={4}
        autoFocus
        value={text}
        placeholder={t.noteEditor.placeholder}
        aria-label={t.noteEditor.textarea(exercise.name)}
        onInput={(e) => setText(e.currentTarget.value)}
        onChange={() => {}}
        onKeyDown={onTextKeyDown}
      />
      <p className="sheet-hint">{t.noteEditor.hint}</p>
      <div className="sheet-actions">
        <button className="btn" onClick={onClose}>{t.common.cancel}</button>
        <button className="btn primary" onClick={save}>{t.noteEditor.save}</button>
      </div>
    </Sheet>
  );
}
