import type { Day, Exercise, Plan, PlansState } from './types.ts';
import { es } from '../i18n/es.ts';

export const createPlan = (plans: Plan[], name: string, fallbackName = es.app.planName(plans.length + 1)): Plan => ({
  id: crypto.randomUUID(),
  name: name.trim() || fallbackName,
  days: [],
});

const cloneExercise = (exercise: Exercise) => ({ ...exercise, id: crypto.randomUUID() });

const cloneDay = (day: Day): Day => ({
  ...day,
  id: crypto.randomUUID(),
  exercises: day.exercises.map(cloneExercise),
});

export const withFreshIds = (plan: Plan): Plan => ({
  ...plan,
  id: crypto.randomUUID(),
  days: plan.days.map(cloneDay),
});

export const duplicatePlan = (plan: Plan, suffix = es.app.copySuffix) => ({ ...withFreshIds(plan), name: `${plan.name}${suffix}` });

export const addPlan = (state: PlansState, plan: Plan, afterId?: string): PlansState => {
  const index = state.plans.findIndex(p => p.id === afterId);
  const plans = index === -1
    ? [...state.plans, plan]
    : [...state.plans.slice(0, index + 1), plan, ...state.plans.slice(index + 1)];
  return { ...state, plans };
};

export const removePlan = (state: PlansState, planId: string): PlansState => {
  const plans = state.plans.filter(p => p.id !== planId);
  if (plans.length === 0) return state;
  const activePlanId = state.activePlanId === planId ? plans[0].id : state.activePlanId;
  return { activePlanId, plans };
};

export const renamePlan = (state: PlansState, planId: string, name: string): PlansState => ({
  ...state,
  plans: state.plans.map(p => (p.id === planId ? { ...p, name } : p)),
});

export const replacePlan = (state: PlansState, plan: Plan): PlansState => ({
  ...state,
  plans: state.plans.map(p => (p.id === plan.id ? plan : p)),
});

export const setActivePlan = (state: PlansState, planId: string): PlansState => ({ ...state, activePlanId: planId });

export const updatePlanDays = (state: PlansState, planId: string, fn: (days: Day[]) => Day[]): PlansState => ({
  ...state,
  plans: state.plans.map(p => (p.id === planId ? { ...p, days: fn(p.days) } : p)),
});

export const getActivePlan = (state: PlansState) =>
  state.plans.find(p => p.id === state.activePlanId) || state.plans[0];

export const findPlanByDay = (state: PlansState, dayId: string) =>
  state.plans.find(p => p.days.some(d => d.id === dayId));

export const exercisesFor = ({ plans }: Pick<PlansState, 'plans'>, planId: string | undefined) => [
  ...plans.filter(p => p.id === planId),
  ...plans.filter(p => p.id !== planId),
].flatMap(p => p.days.flatMap(d => d.exercises));

export const isValidPlansState = (data: unknown): data is { activePlanId: string; plans: unknown[] } =>
  !!data
  && typeof data === 'object'
  && 'activePlanId' in data
  && typeof data.activePlanId === 'string'
  && 'plans' in data
  && Array.isArray(data.plans)
  && data.plans.length > 0;
