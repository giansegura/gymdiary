import { useEffect, useRef, useState } from 'react';
import { defaultPlans } from './data/plan.ts';
import { routinePlan, type RoutineId } from './data/routines.ts';
import { LocaleContext } from './i18n/context.ts';
import type { Lang } from './i18n/langs.ts';
import { messages, type Messages } from './i18n/messages.ts';
import {
  ReadOnlyError,
  loadData,
  saveAllData,
  addSession,
  saveWIP,
  clearWIP,
  loadWIP,
  saveRest,
  loadRest,
  loadUnit,
  saveUnit,
  saveLang,
  savePlans,
  requestPersistence,
  changeSession,
  isInstallHintDismissed,
  dismissInstallHint,
  hasStoredData,
  hasCorruptCopy,
} from './lib/storage.ts';
import type { Unit } from './lib/units.ts';
import { exerciseNames, workoutInUnit, workoutTotals } from './lib/session.ts';
import { exerciseEntries, fillSets, lastTime } from './lib/exerciseHistory.ts';
import { baselineOf, markSet, settleWeights, unmarkSet, type Logged } from './lib/logSet.ts';
import { isObject } from './lib/schema.ts';
import { backStack } from './lib/back.ts';
import { setTotals, startTime } from './lib/workout.ts';
import { installPrompt } from './lib/install.ts';
import { NO_REST } from './lib/rest.ts';
import { backupFileName, createBackup, readBackupFile } from './lib/backup.ts';
import { isOldAddress } from './lib/addresses.ts';
import { decodeMove, forgetMove, pendingMove } from './lib/move.ts';
import { forgetRoutine, pendingRoutine } from './lib/routineLink.ts';
import { historyFileName, renderHistory } from './lib/history.ts';
import { createPlanFile, planFileName, readPlanFile } from './lib/planFile.ts';
import { diffPlans, reconcilePlan, resolveImportTarget } from './lib/planImport.ts';
import { shareOrDownload } from './lib/share.ts';
import { linkSuperset, moveExercise, unlinkSuperset } from './lib/superset.ts';
import {
  createDay,
  addDay,
  removeDay,
  moveDay,
  updateDay,
  createExercise,
  addExercise,
  updateExercise,
} from './lib/plan.ts';
import {
  createPlan,
  duplicatePlan,
  addPlan,
  removePlan,
  replacePlan,
  withFreshIds,
  setActivePlan,
  getActivePlan,
  findPlanByDay,
  withRoutine,
} from './lib/plans.ts';
import type { BackupOk, Day, Exercise, Notes, Plan, PlansState, Rest, Session, SetEntry, StoredData, Workout as WorkoutData } from './lib/types.ts';
import type { PlanDiff } from './lib/planImport.ts';
import type { Metric, Period } from './lib/progress.ts';
import { ConfirmSheet, type ConfirmOptions } from './components/ConfirmSheet.tsx';
import { Home } from './components/Home.tsx';
import { MoveNotice } from './components/MoveNotice.tsx';
import { Workout } from './components/Workout.tsx';
import { Plans } from './components/Plans.tsx';
import { Progress } from './components/Progress.tsx';
import { PlanList } from './components/PlanList.tsx';
import { PlanDay } from './components/PlanDay.tsx';
import { PlanExercise } from './components/PlanExercise.tsx';
import { PlanImport } from './components/PlanImport.tsx';
import { RoutineView } from './components/RoutineView.tsx';
import { Routines } from './components/Routines.tsx';
import { TabBar, type View } from './components/TabBar.tsx';
import { Toast } from './components/Toast.tsx';
import { Brand } from './components/Brand.tsx';
import { UnitSheet } from './components/UnitSheet.tsx';
import { UpdateRequired } from './components/UpdateRequired.tsx';
import { useBack } from './components/useBack.ts';
import { useCanInstall } from './components/useCanInstall.ts';
import { WorkoutSummary } from './components/WorkoutSummary.tsx';

type ViewName = View | 'workout' | 'saved' | 'planList' | 'planDay' | 'planExercise' | 'planImport' | 'routines' | 'routine';

type RoutinesFrom = 'first' | 'plans';

type SavedWorkout = { day: Day; workout: WorkoutData; sessions: Session[]; startedAt: number; savedAt: number };

const TABS: ViewName[] = ['home', 'progress', 'plans'];

const isTab = (view: ViewName): view is View => TABS.includes(view);

const NOTHING_LOGGED: Logged = { workout: {}, baseline: {} };

const DEFAULT_ROUTINE_DAYS = 3;

const hasNamedExercise = (plan: Plan) => plan.days.some(d => d.exercises.some(e => e.name.trim()));

type Ask = (options: ConfirmOptions) => Promise<boolean>;

const saveErrorToast = (t: Messages, e: unknown, fallback: string) =>
  (e instanceof ReadOnlyError ? t.app.newerData : fallback);

const askToReplace = (ask: Ask, t: Messages, { plans, sessions }: BackupOk, textOf: (summary: string) => string) => {
  const summary = t.app.replaceSummary(t.common.plans(plans.plans.length), t.common.workouts(sessions.length));
  return ask({ title: t.app.replaceTitle, text: textOf(summary), confirmLabel: t.app.replace, danger: true });
};

const askToResume = async (ask: Ask, t: Messages, text: string, markedSets: number) => {
  for (;;) {
    const resume = await ask({
      title: t.app.unfinishedTitle,
      text,
      confirmLabel: t.app.resume,
      cancelLabel: t.app.discard,
      dismissible: false,
    });
    if (resume) return true;
    const discard = await ask({
      title: t.app.discardTitle,
      text: t.workout.exitText(markedSets, t.common.markedSets(markedSets)),
      confirmLabel: t.app.discard,
      danger: true,
    });
    if (discard) return false;
  }
};

type Received = { imported?: BackupOk; unit?: Unit; message?: string; failure?: string };

const includesAll = (stored: unknown[], received: unknown[]) => {
  const known = new Set(stored.map(item => JSON.stringify(item)));
  return received.every(item => known.has(JSON.stringify(item)));
};

const isAlreadyHere = ({ plans, sessions }: StoredData, received: BackupOk) =>
  !!plans && includesAll(plans.plans, received.plans.plans) && includesAll(sessions, received.sessions);

const receiveMove = async (hash: string, ask: Ask, t: Messages, stored: StoredData, corrupt: boolean): Promise<Received> => {
  const received = await decodeMove(hash);
  if (!received.ok) return { message: received.reason === 'newer' ? t.app.backupNewer : t.move.invalid };
  if (isAlreadyHere(stored, received)) {
    if (!received.unit || loadUnit()) return { message: t.move.already };
    saveUnit(received.unit);
    return { unit: received.unit, message: t.move.already };
  }
  const unfinished = loadWIP() !== null;
  if (corrupt || unfinished || hasStoredData()) {
    const textOf = (summary: string) =>
      [t.move.replaceText(summary), ...(unfinished ? [t.move.withWorkout] : [])].join(' ');
    if (!(await askToReplace(ask, t, received, textOf))) return {};
  }
  try {
    await saveAllData({ plans: received.plans, sessions: received.sessions });
  } catch (e) {
    console.error(e);
    return { failure: saveErrorToast(t, e, t.app.noSpace) };
  }
  clearWIP();
  if (received.unit) saveUnit(received.unit);
  return { imported: received, unit: received.unit, message: t.app.imported };
};

type Props = { lang?: Lang };

export default function App({ lang = 'es' }: Props) {
  const t = messages[lang];
  const [sessions, setSessions] = useState<Session[]>([]);
  const [plansState, setPlansState] = useState<PlansState>(() => defaultPlans(lang));
  const [unit, setUnit] = useState<Unit | null>(() => loadUnit() ?? (lang === 'es' ? 'kg' : null));
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [routinesFrom, setRoutinesFrom] = useState<RoutinesFrom>('first');
  const [routineDays, setRoutineDays] = useState(DEFAULT_ROUTINE_DAYS);
  const [routineId, setRoutineId] = useState<RoutineId | null>(null);
  const [draft, setDraft] = useState<Plan | null>(null);
  const [view, setView] = useState<ViewName>('home');
  const [activeDay, setActiveDay] = useState<Day | null>(null);
  const [logged, setLogged] = useState(NOTHING_LOGGED);
  const currentWorkout = logged.workout;
  const [currentNotes, setCurrentNotes] = useState<Notes>({});
  const [workoutStartedAt, setWorkoutStartedAt] = useState<number | null>(null);
  const [rest, setRest] = useState<Rest>(NO_REST);
  const [saved, setSaved] = useState<SavedWorkout | null>(null);
  const [progressPeriod, setProgressPeriod] = useState<Period>('week');
  const [progressMetric, setProgressMetric] = useState<Metric>('max');
  const [editingDayId, setEditingDayId] = useState<string | null>(null);
  const [editingExerciseId, setEditingExerciseId] = useState<string | null>(null);
  const [planImport, setPlanImport] = useState<{ plan: Plan; diff: PlanDiff } | null>(null);
  const [question, setQuestion] = useState<{ options: ConfirmOptions; resolve: (value: boolean) => void } | null>(null);
  const [unitQuestion, setUnitQuestion] = useState<((unit: Unit) => void) | null>(null);
  const [unitAsked, setUnitAsked] = useState(false);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState<Error | null>(null);
  const [newerData, setNewerData] = useState(false);
  const [toast, setToast] = useState({ msg: '', visible: false });

  const mountedRef = useRef(false);
  const canInstall = useCanInstall();

  useEffect(() => {
    if (!toast.visible) return;
    const id = setTimeout(() => setToast(t => ({ ...t, visible: false })), 2000);
    return () => clearTimeout(id);
  }, [toast]);

  const showToast = (msg: string) => setToast({ msg, visible: true });

  const hideToast = () => setToast(current => ({ ...current, visible: false }));

  const ask = (options: ConfirmOptions) => new Promise<boolean>((resolve) => setQuestion({ options, resolve }));

  const answer = (value: boolean) => {
    question!.resolve(value);
    setQuestion(null);
  };

  const pickUnit = () => new Promise<Unit>((resolve) => {
    setUnitAsked(true);
    setUnitQuestion(() => resolve);
  });

  const chooseUnit = (chosen: Unit) => {
    saveUnit(chosen);
    unitQuestion!(chosen);
    setUnitQuestion(null);
    setUnit(chosen);
  };

  const changeUnit = (chosen: Unit) => {
    saveUnit(chosen);
    setUnit(chosen);
  };

  const locale = { lang, unit: unit ?? 'kg' };

  const activePlan = getActivePlan(plansState);
  const plan = activePlan.days;
  const editingDraft = draft !== null && draft.id === editingPlanId;
  const editingPlan = editingDraft ? draft : plansState.plans.find(p => p.id === editingPlanId);
  const editingDays = editingPlan?.days ?? [];
  const editingDay = editingDays.find(d => d.id === editingDayId);
  const editingExercise = editingDay?.exercises.find(e => e.id === editingExerciseId);

  const persistPlans = (state: PlansState) => {
    savePlans(state).catch((e) => {
      console.error(e);
      showToast(saveErrorToast(t, e, t.app.saveError));
    });
  };

  const commitPlans = (nextState: PlansState) => {
    setPlansState(nextState);
    persistPlans(nextState);
  };

  const stateWith = (plan: Plan): PlansState => (editingDraft && routinesFrom === 'first'
    ? { activePlanId: plan.id, plans: [plan] }
    : addPlan(plansState, plan));

  const changeEditingPlan = (change: (plan: Plan) => Plan) => {
    if (!editingDraft) {
      commitPlans(replacePlan(plansState, change(editingPlan!)));
      return;
    }
    const next = change(draft);
    if (!hasNamedExercise(next)) {
      setDraft(next);
      return;
    }
    commitPlans(stateWith(next));
    setDraft(null);
  };

  const commitDays = (nextDays: Day[]) => changeEditingPlan(p => ({ ...p, days: nextDays }));

  const commitExercises = (fn: (exercises: Exercise[]) => Exercise[]) =>
    commitDays(editingDays.map(d => (d.id === editingDayId ? { ...d, exercises: fn(d.exercises) } : d)));

  const activatePlan = (planId: string) => {
    commitPlans(setActivePlan(plansState, planId));
    setView('home');
  };

  const openPlanEditor = (planId: string) => {
    setEditingPlanId(planId);
    setView('planList');
  };

  const closePlan = () => {
    setEditingPlanId(null);
    if (editingDraft) {
      setDraft(null);
      setView('routines');
      return;
    }
    setView('plans');
  };

  const openRoutines = () => {
    setRoutinesFrom('plans');
    setView('routines');
  };

  const viewRoutine = (id: RoutineId) => {
    setRoutineId(id);
    setView('routine');
  };

  const chooseRoutine = async (id: RoutineId) => {
    const chosen = routinePlan(id, lang);
    const state = withRoutine(routinesFrom === 'first' ? null : plansState, chosen);
    if (!(await savePlansNow(state))) return;
    setPlansState(state);
    setView('home');
  };

  const createOwnPlan = () => {
    const base = routinesFrom === 'first' ? [] : plansState.plans;
    const own = createPlan(base, '', t.app.planName(base.length + 1));
    setDraft(own);
    openPlanEditor(own.id);
  };

  const duplicateExistingPlan = (planId: string) => {
    const source = plansState.plans.find(p => p.id === planId)!;
    commitPlans(addPlan(plansState, duplicatePlan(source, t.app.copySuffix), planId));
    showToast(t.app.planDuplicated);
  };

  const removeExistingPlan = (planId: string) => {
    commitPlans(removePlan(plansState, planId));
    showToast(t.app.planDeleted);
  };

  const openPlanDay = (dayId: string) => {
    setEditingDayId(dayId);
    setView('planDay');
  };

  const addPlanDay = () => {
    const day = createDay(editingDays, t.planDay.dayLabel(editingDays.length + 1));
    commitDays(addDay(editingDays, day));
    openPlanDay(day.id);
  };

  const closePlanDay = () => {
    setEditingDayId(null);
    setView('planList');
  };

  const removePlanDay = () => {
    commitDays(removeDay(editingDays, editingDayId!));
    closePlanDay();
    showToast(t.app.dayDeleted);
  };

  const openPlanExercise = (exerciseId: string) => {
    setEditingExerciseId(exerciseId);
    setView('planExercise');
  };

  const leavePlanExercise = () => {
    setEditingExerciseId(null);
    setView('planDay');
  };

  const closePlanExercise = () => {
    if (editingExercise && !editingExercise.name.trim()) {
      commitExercises(exercises => unlinkSuperset(exercises, editingExerciseId!).filter(e => e.id !== editingExerciseId));
    }
    leavePlanExercise();
  };

  const addPlanExercise = () => {
    const exercise = createExercise();
    commitDays(addExercise(editingDays, editingDayId!, exercise));
    openPlanExercise(exercise.id);
  };

  const removePlanExercise = () => {
    commitExercises(exercises => unlinkSuperset(exercises, editingExerciseId!).filter(e => e.id !== editingExerciseId));
    leavePlanExercise();
    showToast(t.app.exerciseDeleted);
  };

  const linkPlanExercise = (partnerId: string | null) =>
    commitExercises(exercises => (partnerId
      ? linkSuperset(exercises, editingExerciseId!, partnerId)
      : unlinkSuperset(exercises, editingExerciseId!)));

  const shareFile = async (file: File) => {
    try {
      await shareOrDownload(file);
    } catch (e) {
      console.error(e);
      showToast(t.app.exportError);
    }
  };

  const exportData = () => {
    const now = new Date();
    const json = `${JSON.stringify(createBackup(plansState, sessions, now, loadUnit()), null, 2)}\n`;
    return shareFile(new File([json], backupFileName(now), { type: 'application/json' }));
  };

  const exportHistory = () => {
    if (sessions.length === 0) {
      showToast(t.app.nothingToExport);
      return;
    }
    const now = new Date();
    const text = renderHistory(plansState, sessions, now, locale);
    return shareFile(new File([text], historyFileName(now), { type: 'text/markdown' }));
  };

  const exportPlan = () => {
    const now = new Date();
    const json = `${JSON.stringify(createPlanFile(editingPlan!, sessions, now, locale), null, 2)}\n`;
    return shareFile(new File([json], planFileName(editingPlan!, now), { type: 'application/json' }));
  };

  const savePlansNow = async (state: PlansState) => {
    try {
      await savePlans(state);
      return true;
    } catch (e) {
      console.error(e);
      showToast(saveErrorToast(t, e, t.app.saveError));
      return false;
    }
  };

  const addImportedPlan = async (imported: Plan) => {
    const exercises = imported.days.reduce((sum, d) => sum + d.exercises.length, 0);
    const summary = t.app.newPlanSummary(imported.name, t.common.days(imported.days.length), t.common.exercises(exercises));
    const accepted = await ask({
      title: t.app.newPlanTitle,
      text: t.app.newPlanText(summary),
      confirmLabel: t.app.addPlan,
    });
    if (!accepted) return;
    const fresh = withFreshIds(imported);
    const state = stateWith(fresh);
    if (!(await savePlansNow(state))) return;
    setPlansState(state);
    setDraft(null);
    openPlanEditor(fresh.id);
    showToast(t.app.planAdded);
  };

  const importPlan = async (file: File) => {
    const result = await readPlanFile(file);
    if (!result.ok) {
      const errors: Record<string, string> = {
        invalid: t.app.planFileInvalid,
        backup: t.app.planFileBackup,
        newer: t.app.planFileNewer,
      };
      showToast(errors[result.reason]);
      return;
    }
    const target = resolveImportTarget(editingDraft ? stateWith(draft) : plansState, editingPlanId!, result.plan);
    if (target.kind === 'other') {
      showToast(t.app.otherPlan(target.name));
      return;
    }
    if (target.kind === 'new') {
      await addImportedPlan(result.plan);
      return;
    }
    const next = reconcilePlan(editingPlan!, result.plan);
    setPlanImport({ plan: next, diff: diffPlans(editingPlan!, next) });
    setView('planImport');
  };

  const closePlanImport = () => {
    setPlanImport(null);
    setView('planList');
  };

  const applyPlanImport = async () => {
    if (editingDraft) {
      const next = planImport!.plan;
      if (hasNamedExercise(next)) {
        const state = stateWith(next);
        if (!(await savePlansNow(state))) return;
        setPlansState(state);
        setDraft(null);
      } else {
        setDraft(next);
      }
      closePlanImport();
      showToast(t.app.planUpdated);
      return;
    }
    const state = replacePlan(plansState, planImport!.plan);
    if (!(await savePlansNow(state))) return;
    setPlansState(state);
    closePlanImport();
    showToast(t.app.planUpdated);
  };

  const importData = async (file: File) => {
    const result = await readBackupFile(file);
    if (!result.ok) {
      const errors: Record<string, string | undefined> = {
        newer: t.app.backupNewer,
        plan: t.app.backupIsPlan,
      };
      showToast(errors[result.reason] ?? t.app.backupInvalid);
      return;
    }
    if (!(await askToReplace(ask, t, result, t.app.replaceText))) return;
    try {
      await saveAllData({ plans: result.plans, sessions: result.sessions });
    } catch (e) {
      console.error(e);
      showToast(saveErrorToast(t, e, t.app.noSpace));
      return;
    }
    if (result.unit) changeUnit(result.unit);
    setPlansState(result.plans);
    setSessions(result.sessions);
    setView('home');
    showToast(t.app.imported);
  };

  const changeWorkout = async (target: Session, next: Session | null) => {
    try {
      const changed = await changeSession(sessions, target, next);
      if (!changed) {
        showToast(t.app.workoutChanged);
        return false;
      }
      setSessions(changed);
      showToast(next ? t.app.workoutUpdated : t.app.workoutDeleted);
      return true;
    } catch (e) {
      console.error(e);
      showToast(saveErrorToast(t, e, t.app.changeWorkoutError));
      return false;
    }
  };

  const closeSaved = () => {
    setView(current => (current === 'saved' ? 'home' : current));
    setSaved(null);
  };

  const declineInstall = () => {
    dismissInstallHint();
    closeSaved();
  };

  const acceptInstall = async () => {
    dismissInstallHint();
    await installPrompt.ask();
    closeSaved();
  };

  const up: Partial<Record<ViewName, () => void>> = {
    saved: closeSaved,
    progress: () => setView('home'),
    plans: () => setView('home'),
    planList: closePlan,
    planDay: closePlanDay,
    planExercise: closePlanExercise,
    planImport: closePlanImport,
    routines: routinesFrom === 'plans' ? () => setView('plans') : undefined,
    routine: () => setView('routines'),
  };

  useBack(ready ? up[view] : null);

  useEffect(() => backStack.start(), []);

  useEffect(() => {
    if (mountedRef.current) return;
    mountedRef.current = true;
    requestPersistence();
    saveLang(lang);
    (async () => {
      let corrupt = false;
      const onCorrupt = () => { corrupt = true; };
      const data = await loadData({ onCorrupt, fallback: defaultPlans(lang) });
      if (data.status === 'newer') {
        setNewerData(true);
        return;
      }
      setSessions(data.sessions);
      let activeState = data.plans ?? defaultPlans(lang);
      const hash = pendingMove();
      const moved = hash ? await receiveMove(hash, ask, t, data, corrupt) : {};
      forgetMove();
      if (moved.imported) {
        setSessions(moved.imported.sessions);
        activeState = moved.imported.plans;
      }
      if (moved.unit) setUnit(moved.unit);
      else if (unit === null) await pickUnit();
      const wip = loadWIP();
      const firstTime = !corrupt && !hasCorruptCopy() && !hasStoredData() && wip === null;
      const linkedId = corrupt ? null : pendingRoutine();
      forgetRoutine();
      let linked: Plan | null = null;
      if (linkedId) {
        const plan = routinePlan(linkedId, lang);
        const next = withRoutine(firstTime ? null : activeState, plan);
        try {
          await savePlans(next);
          activeState = next;
          linked = plan;
        } catch (e) {
          console.error(e);
          showToast(saveErrorToast(t, e, t.app.saveError));
        }
      }
      const wipPlan = wip && findPlanByDay(activeState, wip.dayId);
      const wipDay = wipPlan?.days.find(d => d.id === wip!.dayId && d.exercises.length > 0);
      const resume = !!wipDay
        && await askToResume(ask, t, `${wipPlan!.name} · ${wipDay.label}`, workoutTotals(wip!.workout).sets);
      if (resume) {
        if (wipPlan!.id !== activeState.activePlanId) {
          activeState = setActivePlan(activeState, wipPlan!.id);
          savePlans(activeState).catch(console.error);
        }
        setActiveDay(wipDay);
        setLogged({
          workout: wip!.workout,
          baseline: isObject(wip!.baseline) ? wip!.baseline : baselineOf(wip!.workout),
        });
        setCurrentNotes(wip!.notes || {});
        const startedAt = startTime(wip!.startedAt, Date.now());
        setWorkoutStartedAt(startedAt);
        setRest(loadRest(startedAt));
        setView('workout');
      } else if (wip) {
        clearWIP();
      }
      setPlansState(activeState);
      if (firstTime && !linked) {
        setRoutinesFrom('first');
        setView('routines');
      }
      setReady(true);
      const kept = linked && (activeState.plans.find(p => p.id === linked.id) ?? linked);
      const linkedMessage = kept && (getActivePlan(activeState).id === kept.id
        ? t.app.routineActive(kept.name)
        : t.app.routineAdded(kept.name));
      const message = moved.failure ?? (corrupt ? t.app.corrupt : moved.message) ?? linkedMessage;
      if (message) showToast(message);
    })().catch(setLoadError);
  }, [lang, t, unit]);

  const startWorkout = (day: Day) => {
    const next: Logged = { workout: {}, baseline: {} };
    day.exercises.forEach(ex => {
      const fill = fillSets(lastTime(exerciseEntries(sessions, plansState.plans, activePlan.id, ex)), ex.sets);
      next.workout[ex.id] = {};
      next.baseline[ex.id] = {};
      for (let i = 1; i <= ex.sets; i++) {
        next.workout[ex.id][i] = { weight: fill[i]?.weight ?? '', reps: fill[i]?.reps ?? '', done: false };
        if (fill[i]) next.baseline[ex.id][i] = { weight: fill[i].weight };
      }
    });
    setActiveDay(day);
    setLogged(next);
    const startedAt = Date.now();
    setCurrentNotes({});
    setWorkoutStartedAt(startedAt);
    setRest(NO_REST);
    setView('workout');
    saveWIP(activePlan.id, day.id, next.workout, {}, startedAt, locale.unit, next.baseline);
  };

  const restartRest = (alertSeconds: number | null) => {
    const next = { startedAt: Date.now(), alertSeconds };
    setRest(next);
    saveRest(workoutStartedAt!, next);
  };

  const saveProgress = ({ workout, baseline }: Logged, notes: Notes) =>
    saveWIP(activePlan.id, activeDay!.id, workout, notes, workoutStartedAt!, locale.unit, baseline);

  const changeLogged = (change: (prev: Logged) => Logged) => {
    setLogged(prev => {
      const next = change(prev);
      if (next !== prev) saveProgress(next, currentNotes);
      return next;
    });
  };

  const updateSet = (exId: string, setNum: number, patch: SetEntry) => {
    changeLogged(prev => ({
      ...prev,
      workout: {
        ...prev.workout,
        [exId]: { ...prev.workout[exId], [setNum]: { ...prev.workout[exId]?.[setNum], ...patch } },
      },
    }));
  };

  const saveNote = (exId: string, text: string) => {
    const trimmed = text.trim();
    const next = { ...currentNotes };
    if (trimmed) next[exId] = trimmed;
    else delete next[exId];
    setCurrentNotes(next);
    saveProgress(logged, next);
  };

  const saveField = (exId: string, setNum: number, field: 'weight' | 'reps', value: string) => updateSet(exId, setNum, { [field]: value });

  const settleExercise = (exId: string) => changeLogged(prev => settleWeights(prev, exId, locale.unit));

  const togglePC = (exId: string, setNum: number) =>
    updateSet(exId, setNum, { weight: currentWorkout[exId]?.[setNum]?.weight === 'PC' ? '' : 'PC' });

  const toggleDone = (exId: string, setNum: number, alertSeconds: number | null) => {
    const done = !currentWorkout[exId]?.[setNum]?.done;
    if (done) restartRest(alertSeconds);
    const exercise = activeDay!.exercises.find(e => e.id === exId)!;
    changeLogged(prev => (done ? markSet(prev, exercise, setNum, locale.unit) : unmarkSet(prev, exId, setNum)));
  };

  const finishWorkout = async () => {
    const now = new Date().getTime();
    const session: Session = {
      planId: activePlan.id,
      dayId: activeDay!.id,
      date: new Date(startTime(workoutStartedAt, now)).toISOString(),
      exercises: workoutInUnit(structuredClone(currentWorkout), locale.unit),
      notes: { ...currentNotes },
      unit: locale.unit,
      names: exerciseNames(activeDay!.exercises, currentWorkout),
    };
    let next: Session[];
    try {
      next = await addSession(sessions, session);
    } catch (e) {
      console.error(e);
      showToast(saveErrorToast(t, e, t.app.saveWorkoutError));
      return;
    }
    setSessions(next);
    if (installPrompt.available() && !isInstallHintDismissed()) {
      setSaved({ day: activeDay!, workout: currentWorkout, sessions, startedAt: workoutStartedAt!, savedAt: now });
      hideToast();
      leaveWorkout('saved');
      return;
    }
    showToast(t.app.workoutSaved);
    exitWorkout();
  };

  const exitWorkout = () => leaveWorkout('home');

  const leaveWorkout = (destination: ViewName) => {
    clearWIP();
    setView(destination);
    setActiveDay(null);
    setLogged(NOTHING_LOGGED);
    setCurrentNotes({});
    setWorkoutStartedAt(null);
    setRest(NO_REST);
  };

  if (loadError) throw loadError;

  if (newerData) {
    return (
      <LocaleContext.Provider value={{ ...locale, t }}>
        <UpdateRequired />
      </LocaleContext.Provider>
    );
  }

  const confirmSheet = question && (
    <ConfirmSheet key={question.options.title} {...question.options} onConfirm={() => answer(true)} onCancel={() => answer(false)} />
  );

  const unitSheet = unitQuestion && <UnitSheet onPick={chooseUnit} />;

  if (!ready) {
    return (
      <LocaleContext.Provider value={{ ...locale, t }}>
        <main className="app">
          {unitAsked && (
            <header className="home-top">
              <Brand />
            </header>
          )}
        </main>
        {unitSheet}
        {confirmSheet}
      </LocaleContext.Provider>
    );
  }

  const tabbed = isTab(view);
  const inWorkout = view === 'workout' || view === 'saved';
  const Page = inWorkout ? 'div' : 'main';

  return (
    <LocaleContext.Provider value={{ ...locale, t }}>
      <Page className={`app${tabbed ? ' with-tabs' : ''}${inWorkout ? ' app-workout' : ''}`}>
        {view === 'home' && (
          <Home
            plan={plan}
            plans={plansState.plans}
            planName={activePlan.name}
            planId={activePlan.id}
            sessions={sessions}
            onStartWorkout={startWorkout}
            onOpenPlans={() => setView('plans')}
            onOpenPlan={() => openPlanEditor(activePlan.id)}
            notice={isOldAddress() && <MoveNotice plans={plansState} sessions={sessions} onExport={exportData} />}
          />
        )}
        {view === 'routines' && (
          <Routines
            from={routinesFrom}
            days={routineDays}
            onDaysChange={setRoutineDays}
            notice={isOldAddress() && <MoveNotice plans={plansState} sessions={sessions} onExport={exportData} />}
            onUse={(id) => void chooseRoutine(id)}
            onView={viewRoutine}
            onCreate={createOwnPlan}
            onImport={routinesFrom === 'first' ? importData : undefined}
            onBack={routinesFrom === 'plans' ? () => setView('plans') : undefined}
          />
        )}
        {view === 'routine' && routineId && (
          <RoutineView
            plan={routinePlan(routineId, lang)}
            onBack={() => setView('routines')}
            onUse={() => void chooseRoutine(routineId)}
          />
        )}
        {view === 'progress' && (
          <Progress
            plan={activePlan}
            plans={plansState.plans}
            sessions={sessions}
            period={progressPeriod}
            metric={progressMetric}
            onPeriodChange={setProgressPeriod}
            onMetricChange={setProgressMetric}
            onCorrect={changeWorkout}
            onDelete={(session) => changeWorkout(session, null)}
          />
        )}
        {view === 'workout' && activeDay && (
          <Workout
            activeDay={activeDay}
            currentWorkout={currentWorkout}
            currentNotes={currentNotes}
            startedAt={workoutStartedAt!}
            restStartedAt={rest.startedAt}
            restAlert={rest.alertSeconds}
            onRestartRest={restartRest}
            sessions={sessions}
            plans={plansState.plans}
            planId={activePlan.id}
            progressPeriod={progressPeriod}
            progressMetric={progressMetric}
            onProgressPeriodChange={setProgressPeriod}
            onProgressMetricChange={setProgressMetric}
            onSaveField={saveField}
            onLeaveWeight={settleExercise}
            onSaveNote={saveNote}
            onTogglePC={togglePC}
            onToggleDone={toggleDone}
            onFinish={finishWorkout}
            onExit={exitWorkout}
          />
        )}
        {view === 'saved' && saved && (
          <WorkoutSummary
            day={saved.day}
            workout={saved.workout}
            sessions={saved.sessions}
            plans={plansState.plans}
            planId={activePlan.id}
            startedAt={saved.startedAt}
            {...setTotals(saved.day.exercises, saved.workout)}
            savedAt={saved.savedAt}
            onInstall={() => void acceptInstall()}
            onLater={declineInstall}
          />
        )}
        {view === 'plans' && (
          <Plans
            plans={plansState.plans}
            activePlanId={activePlan.id}
            sessions={sessions}
            onActivate={activatePlan}
            onEdit={openPlanEditor}
            onDuplicate={duplicateExistingPlan}
            onRemove={removeExistingPlan}
            onCreate={openRoutines}
            onExport={exportData}
            onExportHistory={exportHistory}
            onImport={importData}
            onUnitChange={changeUnit}
            onInstall={canInstall ? () => void installPrompt.ask() : undefined}
          />
        )}
        {view === 'planList' && editingPlan && (
          <PlanList
            plan={editingDays}
            planName={editingPlan.name}
            backLabel={editingDraft ? t.routines.back : undefined}
            onBack={closePlan}
            onRename={(name) => changeEditingPlan(p => ({ ...p, name }))}
            onOpenDay={openPlanDay}
            onAdd={addPlanDay}
            onMove={(dayId, delta) => commitDays(moveDay(editingDays, dayId, delta))}
            onExportPlan={exportPlan}
            onImportPlan={importPlan}
          />
        )}
        {view === 'planImport' && editingPlan && planImport && (
          <PlanImport
            planName={editingPlan.name}
            diff={planImport.diff}
            onApply={applyPlanImport}
            onCancel={closePlanImport}
          />
        )}
        {view === 'planDay' && editingDay && (
          <PlanDay
            day={editingDay}
            planId={editingPlanId!}
            planName={editingPlan!.name}
            sessions={sessions}
            onBack={closePlanDay}
            onUpdateDay={(patch) => commitDays(updateDay(editingDays, editingDayId!, patch))}
            onAddExercise={addPlanExercise}
            onOpenExercise={openPlanExercise}
            onMoveExercise={(exId, delta) => commitExercises(exercises => moveExercise(exercises, exId, delta))}
            onRemoveDay={removePlanDay}
          />
        )}
        {view === 'planExercise' && editingDay && editingExercise && (
          <PlanExercise
            day={editingDay}
            exercise={editingExercise}
            onBack={closePlanExercise}
            onUpdate={(patch) => commitDays(updateExercise(editingDays, editingDayId!, editingExerciseId!, patch))}
            onLink={linkPlanExercise}
            onRemove={removePlanExercise}
          />
        )}
      </Page>
      {tabbed && <TabBar view={view} onChange={setView} />}
      <Toast msg={toast.msg} visible={toast.visible} />
      {confirmSheet}
    </LocaleContext.Provider>
  );
}
