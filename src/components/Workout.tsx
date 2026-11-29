import type { Day, Exercise, Notes, Session, Workout as WorkoutData } from '../lib/types.ts';
import type { Metric, Period } from '../lib/progress.ts';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '../i18n/context.ts';
import { restOf } from '../lib/plan.ts';
import { groupExercises, restAfterStep } from '../lib/superset.ts';
import { countDone, formatElapsed, isDone, nextGroupIndex, pendingStep, positionText } from '../lib/workout.ts';
import { ConfirmSheet } from './ConfirmSheet.tsx';
import { ExerciseMore } from './ExerciseMore.tsx';
import { ExerciseNoteEditor } from './ExerciseNoteEditor.tsx';
import { Icon } from './Icon.tsx';
import { ProgressSheet } from './ProgressSheet.tsx';
import { SetTable } from './SetTable.tsx';
import { useBack } from './useBack.ts';
import { WorkoutIndex } from './WorkoutIndex.tsx';
import { WorkoutSummary } from './WorkoutSummary.tsx';

let audioCtx: AudioContext | null = null;

const primeAudio = () => {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') void audioCtx.resume();
};

const playAlert = () => {
  const ctx = audioCtx;
  if (!ctx) return;
  [0, 0.28, 0.56].forEach((offset) => {
    const at = ctx.currentTime + offset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.35, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 0.24);
  });
};

const INTERACTIVE = 'input, textarea, select, button, a, [contenteditable="true"], [role="dialog"], [role="alertdialog"]';

const isInteractive = (target: EventTarget | null) => target instanceof Element && !!target.closest(INTERACTIVE);

const isModalOpen = () => !!document.querySelector('[aria-modal="true"]');

const useSecondsSince = (start: number | null, interval: number) => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (start === null) return undefined;
    const id = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(id);
  }, [start, interval]);

  return start === null ? 0 : Math.max(0, Math.floor((now - start) / 1000));
};

type RestTimerProps = { startedAt: number | null; alertSeconds: number | null; onRestart: () => void };

const RestTimer = ({ startedAt, alertSeconds, onRestart }: RestTimerProps) => {
  const { t } = useLocale();
  const elapsed = useSecondsSince(startedAt, 250);
  const alertedFor = useRef<number | null>(null);
  const running = startedAt !== null;
  const over = running && alertSeconds !== null && elapsed >= alertSeconds;

  useEffect(() => {
    if (!over || alertedFor.current === startedAt) return;
    alertedFor.current = startedAt;
    playAlert();
  }, [over, startedAt]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat || isInteractive(e.target) || isModalOpen()) return;
      e.preventDefault();
      onRestart();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onRestart]);

  return (
    <div className={`rest${running ? '' : ' idle'}${over ? ' over' : ''}`}>
      <span role="timer" aria-label={t.workout.rest} className="rest-time">{formatElapsed(elapsed)}</span>
      <button className="rest-restart" aria-label={t.workout.restartRest} onClick={onRestart}>
        <Icon name="restart" size={20} />
      </button>
      <span className="sr-only" role="status">{over ? t.workout.restOver : ''}</span>
    </div>
  );
};

const WorkoutTimer = ({ startedAt }: { startedAt: number }) => {
  const { t } = useLocale();
  const elapsed = useSecondsSince(startedAt, 1000);

  return (
    <span className="workout-total">
      <span className="workout-total-rest">{t.workout.restPrefix}</span>
      {t.workout.total}<span role="timer" aria-label={t.workout.totalTime} className="workout-timer">{formatElapsed(elapsed)}</span>
    </span>
  );
};

type SheetState =
  | { type: 'exit' | 'index'; opener: HTMLElement }
  | { type: 'more' | 'progress' | 'note'; exercise: Exercise; opener: HTMLElement };

type Props = {
  activeDay: Day;
  currentWorkout: WorkoutData;
  currentNotes: Notes;
  startedAt: number;
  restStartedAt: number | null;
  restAlert?: number | null;
  onRestartRest: (alertSeconds: number | null) => void;
  sessions: Session[];
  planId: string | undefined;
  progressPeriod: Period;
  progressMetric: Metric;
  onProgressPeriodChange: (period: Period) => void;
  onProgressMetricChange: (metric: Metric) => void;
  onSaveField: (exerciseId: string, set: number, field: 'weight' | 'reps', value: string) => void;
  onSaveNote: (exerciseId: string, text: string) => void;
  onTogglePC: (exerciseId: string, set: number) => void;
  onToggleDone: (exerciseId: string, set: number, rest: number | null) => void;
  onFinish: () => void;
  onExit: () => void;
};

export function Workout({
  activeDay,
  currentWorkout,
  currentNotes,
  startedAt,
  restStartedAt,
  restAlert = null,
  onRestartRest,
  sessions,
  planId,
  progressPeriod,
  progressMetric,
  onProgressPeriodChange,
  onProgressMetricChange,
  onSaveField,
  onSaveNote,
  onTogglePC,
  onToggleDone,
  onFinish,
  onExit,
}: Props) {
  const { t } = useLocale();
  const groups = useMemo(() => groupExercises(activeDay.exercises), [activeDay]);
  const [groupIndex, setGroupIndex] = useState(() => {
    const first = groups.findIndex(group => pendingStep(group, currentWorkout));
    return first === -1 ? 0 : first;
  });
  const [finishing, setFinishing] = useState(false);
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const closeSheet = useCallback(() => setSheet(null), []);
  const activeRow = useRef<HTMLDivElement>(null);
  const exitRef = useRef<HTMLButtonElement>(null);
  const shownGroup = useRef(groupIndex);

  useBack(finishing ? () => setFinishing(false) : () => setSheet({ type: 'exit', opener: exitRef.current! }));

  useEffect(() => {
    window.addEventListener('pointerdown', primeAudio);
    window.addEventListener('keydown', primeAudio);
    return () => {
      window.removeEventListener('pointerdown', primeAudio);
      window.removeEventListener('keydown', primeAudio);
    };
  }, []);

  const exercises = activeDay.exercises;
  const total = exercises.reduce((sum, ex) => sum + ex.sets, 0);
  const completed = exercises.reduce((sum, ex) => sum + countDone(currentWorkout, ex), 0);
  const group = groups[groupIndex];
  const pending = pendingStep(group, currentWorkout);
  const pendingKey = pending ? `${pending.exercise.id}:${pending.set}` : null;
  const idleAlert = restOf(pending?.exercise ?? group.exercises[0]);
  const restart = useCallback(() => onRestartRest(idleAlert), [onRestartRest, idleAlert]);

  useEffect(() => {
    if (shownGroup.current !== groupIndex) {
      shownGroup.current = groupIndex;
      window.scrollTo(0, 0);
      return;
    }
    activeRow.current?.scrollIntoView?.({ block: 'nearest' });
  }, [groupIndex, pendingKey]);

  const toggleDone = (exercise: Exercise, set: number) => {
    const step = { exercise, set };
    if (isDone(currentWorkout, step)) {
      onToggleDone(exercise.id, set, null);
      return;
    }
    const after = {
      ...currentWorkout,
      [exercise.id]: { ...currentWorkout[exercise.id], [set]: { ...currentWorkout[exercise.id]?.[set], done: true } },
    };
    onToggleDone(exercise.id, set, restAfterStep(group, step, after));
    if (pendingStep(group, after)) return;
    const next = nextGroupIndex(groups, after, groupIndex);
    if (next !== null) setGroupIndex(next);
  };

  if (finishing) {
    return (
      <WorkoutSummary
        day={activeDay}
        workout={currentWorkout}
        sessions={sessions}
        planId={planId}
        startedAt={startedAt}
        completed={completed}
        total={total}
        onBack={() => setFinishing(false)}
        onSave={onFinish}
      />
    );
  }

  const rounds = Math.max(...group.exercises.map(e => e.sets));
  const position = positionText(groups, groupIndex, t);

  return (
    <div className="workout" style={{ '--accent': activeDay.color }}>
      <header className="workout-top">
        <button
          ref={exitRef}
          className="round-btn"
          aria-label={t.workout.exit}
          onClick={(e) => setSheet({ type: 'exit', opener: e.currentTarget })}
        >
          <Icon name="close" />
        </button>
        <div className="workout-clock">
          <RestTimer startedAt={restStartedAt} alertSeconds={restAlert} onRestart={restart} />
          <WorkoutTimer startedAt={startedAt} />
        </div>
        <button className="pill-btn" onClick={() => setFinishing(true)}>{t.workout.finish}</button>
      </header>
      <main className={`workout-main${group.superset ? ' superset' : ''}`}>
        {group.superset && (
          <h1 className="kicker">
            {pending ? t.workout.supersetRound(pending.set, rounds) : t.workout.supersetDone}
          </h1>
        )}
        {group.exercises.map(exercise => (
          <SetTable
            key={exercise.id}
            exercise={exercise}
            sets={currentWorkout[exercise.id]}
            activeSet={pending?.exercise.id === exercise.id ? pending.set : null}
            activeRow={activeRow}
            level={group.superset ? 2 : 1}
            noted={!!currentNotes[exercise.id]}
            onSaveField={onSaveField}
            onTogglePC={onTogglePC}
            onToggleDone={toggleDone}
            onMore={(e) => setSheet({ type: 'more', exercise, opener: e.currentTarget })}
          />
        ))}
        <span className="sr-only" aria-live="polite">{t.workout.setsDone(completed, total)}</span>
      </main>
      <footer className="workout-foot">
        {completed === total && (
          <button className="btn primary big" onClick={() => setFinishing(true)}>{t.workout.finishWorkout}</button>
        )}
        <nav className="workout-nav" aria-label={t.workout.exercises}>
          <button
            className="nav-btn"
            aria-label={t.workout.previous}
            disabled={groupIndex === 0}
            onClick={() => setGroupIndex(groupIndex - 1)}
          >
            <Icon name="left" size={24} strokeWidth={2.6} />
          </button>
          <button
            className="nav-position"
            aria-label={t.workout.position(position)}
            onClick={(e) => setSheet({ type: 'index', opener: e.currentTarget })}
          >
            {position}
          </button>
          <button
            className="nav-btn"
            aria-label={t.workout.nextExercise}
            disabled={groupIndex === groups.length - 1}
            onClick={() => setGroupIndex(groupIndex + 1)}
          >
            <Icon name="right" size={24} strokeWidth={2.6} />
          </button>
        </nav>
      </footer>
      {sheet?.type === 'exit' && (
        <ConfirmSheet
          title={t.workout.exitTitle}
          text={t.workout.exitText(completed, t.common.markedSets(completed))}
          confirmLabel={t.workout.exit}
          cancelLabel={t.workout.keepTraining}
          danger
          opener={sheet.opener}
          onConfirm={onExit}
          onCancel={closeSheet}
        />
      )}
      {sheet?.type === 'index' && (
        <WorkoutIndex
          groups={groups}
          workout={currentWorkout}
          currentIndex={groupIndex}
          opener={sheet.opener}
          onPick={(index) => {
            setGroupIndex(index);
            closeSheet();
          }}
          onClose={closeSheet}
        />
      )}
      {sheet?.type === 'more' && (
        <ExerciseMore
          exercise={sheet.exercise}
          note={currentNotes[sheet.exercise.id] || ''}
          opener={sheet.opener}
          onEditNote={() => setSheet({ ...sheet, type: 'note' })}
          onShowProgress={() => setSheet({ ...sheet, type: 'progress' })}
          onClose={closeSheet}
        />
      )}
      {sheet?.type === 'progress' && (
        <ProgressSheet
          exercise={sheet.exercise}
          opener={sheet.opener}
          color={activeDay.color}
          sessions={sessions}
          planId={planId}
          period={progressPeriod}
          metric={progressMetric}
          onPeriodChange={onProgressPeriodChange}
          onMetricChange={onProgressMetricChange}
          onClose={closeSheet}
        />
      )}
      {sheet?.type === 'note' && (
        <ExerciseNoteEditor
          exercise={sheet.exercise}
          opener={sheet.opener}
          value={currentNotes[sheet.exercise.id] || ''}
          onSave={onSaveNote}
          onClose={closeSheet}
        />
      )}
    </div>
  );
}
