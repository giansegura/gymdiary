import type { Day, Exercise, Notes, Plan, Session, Workout as WorkoutData } from '../lib/types.ts';
import type { Metric, Period } from '../lib/progress.ts';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocale } from '../i18n/context.ts';
import { exerciseEntries, fillSets, lastNote, lastTime } from '../lib/exerciseHistory.ts';
import { missingFields, type Field } from '../lib/logSet.ts';
import { restOf } from '../lib/plan.ts';
import { groupExercises, restAfterStep } from '../lib/superset.ts';
import { formatElapsed, isDone, nextGroupIndex, pendingStep, positionText, setTotals } from '../lib/workout.ts';
import { ConfirmSheet } from './ConfirmSheet.tsx';
import { ExerciseMore } from './ExerciseMore.tsx';
import { ExerciseNoteEditor } from './ExerciseNoteEditor.tsx';
import { Icon } from './Icon.tsx';
import { ignoreHeldEnter } from './ignoreHeldEnter.ts';
import { ProgressSheet } from './ProgressSheet.tsx';
import { SetTable } from './SetTable.tsx';
import { useBack } from './useBack.ts';
import { useVisibleTop } from './useVisibleTop.ts';
import { WorkoutIndex } from './WorkoutIndex.tsx';
import { WorkoutSummary } from './WorkoutSummary.tsx';

const VIBRATION = [200, 100, 200, 100, 200];

let audioCtx: AudioContext | null = null;

const primeAudio = () => {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
  } catch {
    return;
  }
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

const vibrate = () => {
  navigator.vibrate?.(VIBRATION);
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
  const running = startedAt !== null;
  const over = running && alertSeconds !== null && elapsed >= alertSeconds;
  const alertedFor = useRef(over ? startedAt : null);

  useEffect(() => {
    if (!over || alertedFor.current === startedAt) return;
    alertedFor.current = startedAt;
    vibrate();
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
    <div className={`rest${running ? '' : ' idle'}${over ? ' over' : ''}${elapsed >= 3600 ? ' long' : ''}`}>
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

const setKey = (exerciseId: string, set: number) => `${exerciseId}:${set}`;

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
  plans: Plan[];
  planId: string | undefined;
  progressPeriod: Period;
  progressMetric: Metric;
  onProgressPeriodChange: (period: Period) => void;
  onProgressMetricChange: (metric: Metric) => void;
  onSaveField: (exerciseId: string, set: number, field: Field, value: string) => void;
  onLeaveWeight: (exerciseId: string) => void;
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
  plans,
  planId,
  progressPeriod,
  progressMetric,
  onProgressPeriodChange,
  onProgressMetricChange,
  onSaveField,
  onLeaveWeight,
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
  const [attempt, setAttempt] = useState<{ exerciseId: string; set: number } | null>(null);
  const [unreadable, setUnreadable] = useState<Record<string, string>>({});
  const visibleTop = useVisibleTop();
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const closeSheet = useCallback(() => setSheet(null), []);
  const activeRow = useRef<HTMLDivElement>(null);
  const exitRef = useRef<HTMLButtonElement>(null);
  const shownGroup = useRef<number | null>(null);
  const finishRef = useRef<HTMLButtonElement>(null);
  const positionRef = useRef<HTMLButtonElement>(null);
  const footRef = useRef<HTMLElement>(null);
  const [focusRequest, setFocusRequest] = useState(0);
  const [moved, setMoved] = useState(false);
  const requestFocus = () => setFocusRequest(count => count + 1);

  const leaveSummary = () => {
    setFinishing(false);
    requestFocus();
  };

  useBack(finishing ? leaveSummary : () => setSheet({ type: 'exit', opener: exitRef.current! }));

  useEffect(() => {
    primeAudio();
    window.addEventListener('pointerdown', primeAudio);
    window.addEventListener('keydown', primeAudio);
    return () => {
      window.removeEventListener('pointerdown', primeAudio);
      window.removeEventListener('keydown', primeAudio);
    };
  }, []);

  const history = useMemo(() => new Map(activeDay.exercises.map(exercise => {
    const entries = exerciseEntries(sessions, plans, planId, exercise);
    const last = lastTime(entries);
    return [exercise.id, {
      lastSets: Object.values(last?.sets ?? {}),
      fill: fillSets(last, exercise.sets),
      note: lastNote(entries),
    }];
  })), [activeDay, sessions, plans, planId]);

  const textOf = (exerciseId: string, set: number) => unreadable[setKey(exerciseId, set)];

  const forgetText = (exerciseId: string, set: number) => setUnreadable(prev =>
    Object.fromEntries(Object.entries(prev).filter(([key]) => key !== setKey(exerciseId, set))));

  const keepText = (exerciseId: string, set: number, text: string, before: string | undefined) => {
    setUnreadable(prev => ({ ...prev, [setKey(exerciseId, set)]: text }));
    onSaveField(exerciseId, set, 'weight', before ?? '');
  };

  const saveField = (exerciseId: string, set: number, field: Field, value: string) => {
    if (field === 'weight') forgetText(exerciseId, set);
    onSaveField(exerciseId, set, field, value);
  };

  const togglePC = (exerciseId: string, set: number) => {
    const covered = textOf(exerciseId, set) !== undefined && currentWorkout[exerciseId]?.[set]?.weight === 'PC';
    forgetText(exerciseId, set);
    if (!covered) onTogglePC(exerciseId, set);
  };

  const missing = (exercise: Exercise, set: number): Field[] => {
    const current = currentWorkout[exercise.id]?.[set];
    if (current?.done) return [];
    const filled = history.get(exercise.id)!.fill[set];
    const fields = missingFields(current, !!filled && !filled.weight);
    return textOf(exercise.id, set) === undefined ? fields : ['weight', ...fields.filter(field => field !== 'weight')];
  };

  const leaveGroup = () => groups[groupIndex].exercises.forEach(exercise => onLeaveWeight(exercise.id));

  const showGroup = (index: number) => {
    leaveGroup();
    setAttempt(null);
    setGroupIndex(index);
    setMoved(true);
  };

  const stepTo = (index: number) => {
    if (index >= 0 && index < groups.length) showGroup(index);
  };

  const showSummary = () => {
    leaveGroup();
    setFinishing(true);
  };

  const { completed, total } = setTotals(activeDay.exercises, currentWorkout);
  const group = groups[groupIndex];
  const pending = pendingStep(group, currentWorkout);
  const pendingKey = pending ? `${pending.exercise.id}:${pending.set}` : null;
  const idleAlert = restOf(pending?.exercise ?? group.exercises[0]);
  const restart = useCallback(() => onRestartRest(idleAlert), [onRestartRest, idleAlert]);

  const unreadableHere = group.exercises.some(exercise =>
    Array.from({ length: exercise.sets }, (_, i) => i + 1).some(set => textOf(exercise.id, set) !== undefined));

  useEffect(() => {
    if (!attempt && !unreadableHere) return undefined;
    const reveal = () => document.activeElement?.closest('.set-row')?.scrollIntoView?.({ block: 'nearest' });
    reveal();
    window.addEventListener('resize', reveal);
    return () => window.removeEventListener('resize', reveal);
  }, [attempt, unreadableHere]);

  useLayoutEffect(() => {
    const measureFoot = () => footRef.current?.parentElement?.style.setProperty('--foot', `${footRef.current.offsetHeight}px`);
    measureFoot();
    window.addEventListener('resize', measureFoot);
    return () => window.removeEventListener('resize', measureFoot);
  });

  useEffect(() => {
    if (shownGroup.current !== groupIndex) {
      shownGroup.current = groupIndex;
      window.scrollTo(0, 0);
      return;
    }
    activeRow.current?.scrollIntoView?.({ block: 'nearest' });
  }, [groupIndex, pendingKey]);

  useEffect(() => {
    activeRow.current?.scrollIntoView?.({ block: 'nearest' });
    const target = activeRow.current?.querySelector<HTMLButtonElement>('.set-check') ?? finishRef.current ?? positionRef.current;
    target?.focus({ preventScroll: true });
  }, [focusRequest]);

  const toggleDone = (exercise: Exercise, set: number) => {
    const step = { exercise, set };
    setAttempt(null);
    if (isDone(currentWorkout, step)) {
      onToggleDone(exercise.id, set, null);
      return;
    }
    const after = {
      ...currentWorkout,
      [exercise.id]: { ...currentWorkout[exercise.id], [set]: { ...currentWorkout[exercise.id]?.[set], done: true } },
    };
    onToggleDone(exercise.id, set, restAfterStep(group, step, after));
    requestFocus();
    if (pendingStep(group, after)) return;
    const next = nextGroupIndex(groups, after, groupIndex);
    if (next !== null) showGroup(next);
  };

  if (finishing) {
    return (
      <WorkoutSummary
        day={activeDay}
        workout={currentWorkout}
        sessions={sessions}
        plans={plans}
        planId={planId}
        startedAt={startedAt}
        completed={completed}
        total={total}
        onBack={leaveSummary}
        onSave={onFinish}
      />
    );
  }

  const rounds = Math.max(...group.exercises.map(e => e.sets));
  const position = positionText(groups, groupIndex, t);

  return (
    <div className="workout" style={{ '--accent': activeDay.color, '--visible-top': `${visibleTop}px` }}>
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
        <button className="pill-btn" onClick={showSummary}>{t.workout.finish}</button>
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
            lastSets={history.get(exercise.id)!.lastSets}
            previousNote={history.get(exercise.id)!.note}
            attempted={attempt?.exerciseId === exercise.id ? attempt.set : null}
            missing={(set) => missing(exercise, set)}
            unreadable={(set) => textOf(exercise.id, set)}
            onMissing={(exerciseId, set) => setAttempt({ exerciseId, set })}
            onSaveField={saveField}
            onUnreadable={keepText}
            onLeaveWeight={onLeaveWeight}
            onTogglePC={togglePC}
            onToggleDone={toggleDone}
            onMore={(e) => setSheet({ type: 'more', exercise, opener: e.currentTarget })}
          />
        ))}
        <span className="sr-only" aria-live="polite">{t.workout.setsDone(completed, total)}</span>
        <span className="sr-only" aria-live="polite">
          {moved ? t.workout.nowOn(group.exercises.map(exercise => exercise.name).join(` ${t.common.and} `), position, group.exercises.length) : ''}
        </span>
      </main>
      <footer ref={footRef} className="workout-foot">
        {completed === total && (
          <button ref={finishRef} className="btn primary big" onClick={showSummary} onKeyDown={ignoreHeldEnter}>
            {t.workout.finishWorkout}
          </button>
        )}
        <nav className="workout-nav" aria-label={t.workout.exercises}>
          <button
            className="nav-btn"
            aria-label={t.workout.previous}
            aria-disabled={groupIndex === 0}
            onClick={() => stepTo(groupIndex - 1)}
          >
            <Icon name="left" size={24} strokeWidth={2.6} />
          </button>
          <button
            ref={positionRef}
            className="nav-position"
            aria-label={t.workout.position(position, group.exercises.length)}
            onClick={(e) => setSheet({ type: 'index', opener: e.currentTarget })}
            onKeyDown={ignoreHeldEnter}
          >
            {position}
          </button>
          <button
            className="nav-btn"
            aria-label={t.workout.nextExercise}
            aria-disabled={groupIndex === groups.length - 1}
            onClick={() => stepTo(groupIndex + 1)}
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
            showGroup(index);
            closeSheet();
            requestFocus();
          }}
          onClose={closeSheet}
        />
      )}
      {sheet?.type === 'more' && (
        <ExerciseMore
          exercise={sheet.exercise}
          note={currentNotes[sheet.exercise.id] || ''}
          previousNote={history.get(sheet.exercise.id)!.note}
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
          plans={plans}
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
