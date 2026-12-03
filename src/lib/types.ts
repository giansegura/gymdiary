import type { Unit } from './units.ts';

export type Exercise = {
  id: string;
  name: string;
  sets: number;
  reps: string;
  allowBW?: boolean;
  notes?: string;
  rest?: number;
  superset?: string;
};

export type Day = {
  id: string;
  label: string;
  color: string;
  exercises: Exercise[];
};

export type Plan = {
  id: string;
  name: string;
  days: Day[];
};

export type PlansState = {
  activePlanId: string;
  plans: Plan[];
};

export type SetEntry = {
  weight?: string;
  reps?: string;
  done?: boolean;
};

export type Workout = Record<string, Record<number, SetEntry>>;

export type Notes = Record<string, string>;

export type Rest = { startedAt: number | null; alertSeconds: number | null };

export type Session = {
  planId?: string;
  dayId: string;
  date: string;
  exercises: Workout;
  notes?: Notes;
  unit?: Unit;
  names?: Record<string, string>;
};

export type Wip = {
  planId: string;
  dayId: string;
  workout: Workout;
  notes: Notes;
  startedAt: number;
  unit?: Unit;
  baseline?: Workout;
};

export type StoredData = {
  plans: PlansState | null;
  sessions: Session[];
};

export type Backup = {
  app: 'gymdiary';
  version: number;
  exportedAt: string;
  plans: PlansState;
  sessions: Session[];
  unit?: Unit;
};

export type BackupOk = { ok: true; plans: PlansState; sessions: Session[]; unit?: Unit };

export type ParsedBackup = BackupOk | { ok: false; reason: 'invalid' | 'newer' | 'plan' };

export type PlanHistoryExercise = { id: string; name: string; sets: string[]; note?: string };

export type PlanHistoryEntry = {
  date: string;
  day: string;
  dayId: string;
  exercises: PlanHistoryExercise[];
};

export type PlanFile = {
  app: 'gymdiary';
  kind: 'plan';
  version: number;
  exportedAt: string;
  instructions: string;
  plan: Plan;
  history: PlanHistoryEntry[];
};

export type ParsedPlanFile =
  | { ok: true; plan: Plan }
  | { ok: false; reason: 'invalid' | 'newer' | 'backup' };

export type Group = { superset: boolean; exercises: Exercise[] };

export type Step = { exercise: Exercise; set: number };

export type LoadOk = { status: 'ok'; plans: PlansState | null; sessions: Session[] };

export type LoadStatus = { status: 'newer' } | LoadOk;
