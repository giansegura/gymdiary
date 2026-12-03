import type { Day, Exercise, Plan, PlansState, Session } from './types.ts';
import { MAX_SETS, parseRest } from './plan.ts';
import { isValidPlansState } from './plans.ts';
import { isUnit } from './units.ts';

export const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);

export const APP_NAME = 'gymdiary';

const KNOWN_APP_NAMES: readonly unknown[] = [APP_NAME, 'reps'];

export const isAppName = (value: unknown) => KNOWN_APP_NAMES.includes(value);

const isString = (value: unknown): value is string => typeof value === 'string';

const isOptionalString = (value: unknown): value is string | undefined => value === undefined || isString(value);

const isOptionalStringMap = (value: unknown) => value === undefined || (isObject(value) && Object.values(value).every(isString));

const isValidSets = (sets: unknown): sets is number =>
  typeof sets === 'number' && Number.isInteger(sets) && sets >= 1 && sets <= MAX_SETS;

const isOptionalRest = (rest: unknown) => rest === undefined || parseRest(rest) === rest;

const isValidExercise = (ex: unknown): ex is Exercise =>
  isObject(ex)
  && isString(ex.id)
  && isString(ex.name)
  && isString(ex.reps)
  && isValidSets(ex.sets)
  && isOptionalString(ex.notes)
  && isOptionalRest(ex.rest)
  && isOptionalString(ex.superset);

const isValidDay = (day: unknown): day is Day =>
  isObject(day)
  && isString(day.id)
  && isString(day.label)
  && isString(day.color)
  && Array.isArray(day.exercises)
  && day.exercises.every(isValidExercise);

export const isValidPlan = (plan: unknown): plan is Plan =>
  isObject(plan)
  && isString(plan.id)
  && isString(plan.name)
  && Array.isArray(plan.days)
  && plan.days.every(isValidDay);

export const isValidPlans = (state: unknown): state is PlansState => isValidPlansState(state) && state.plans.every(isValidPlan);

export const isValidSession = (session: unknown): session is Session =>
  isObject(session)
  && isString(session.dayId)
  && isString(session.date)
  && isObject(session.exercises)
  && isOptionalStringMap(session.notes)
  && (session.unit === undefined || isUnit(session.unit))
  && isOptionalStringMap(session.names);
