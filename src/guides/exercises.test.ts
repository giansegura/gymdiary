import { describe, expect, it } from 'vitest';
import { ALL_ROUTINES, ROUTINES, routinePlan } from '../data/routines.ts';
import { LANGS } from '../i18n/langs.ts';
import { messages } from '../i18n/messages.ts';
import { DEFAULT_REST } from '../lib/plan.ts';
import { EXERCISE_GUIDES, exerciseGuideFor, exerciseRoutines } from './exercises.ts';
import { GUIDE_IDS } from './guides.ts';

const expected = (name: string, lang: 'es' | 'en') =>
  ROUTINES.flatMap(routine => {
    const plan = routinePlan(routine, lang);
    return plan.days.flatMap(day =>
      day.exercises
        .filter(exercise => exercise.name === name)
        .map(exercise => ({ routine, plan: plan.name, day: day.label, exercise: exercise.name, sets: exercise.sets, reps: exercise.reps })),
    );
  });

const withoutRest = (rows: ReturnType<typeof exerciseRoutines>) =>
  rows.map(({ routine, plan, day, exercise, sets, reps }) => ({ routine, plan, day, exercise, sets, reps }));

describe('exerciseRoutines', () => {
  it('la sentadilla y el press de banca salen en las tres rutinas listas', () => {
    (['squat', 'bench-press'] as const).forEach(id => {
      const rows = exerciseRoutines(EXERCISE_GUIDES[id], 'es');
      expect(new Set(rows.map(row => row.routine))).toEqual(new Set(ROUTINES));
    });
  });

  it('usa el día, las series y las repeticiones del plan real', () => {
    LANGS.forEach(lang => {
      const key = EXERCISE_GUIDES.squat[0];
      const rows = exerciseRoutines(EXERCISE_GUIDES.squat, lang);
      expect(withoutRest(rows)).toEqual(expected(messages[lang].defaultPlan.exercises[key], lang));
      expect(rows.every(row => row.sets === 3 && row.reps === '8')).toBe(true);
    });
  });

  it('el press de banca sale en el primer día de Full Body y de Torso-Pierna', () => {
    const rows = exerciseRoutines(EXERCISE_GUIDES['bench-press'], 'es');
    expect(rows.map(row => `${row.plan} · ${row.day}`)).toEqual([
      `Full Body · ${messages.es.planDay.dayLabel(1)}`,
      `${messages.es.routines.upperLower} · ${messages.es.routines.days.upperA}`,
      `${messages.es.routines.pushPullLegs} · ${messages.es.routines.days.push}`,
    ]);
  });

  it('el peso muerto da las filas del rumano', () => {
    LANGS.forEach(lang => {
      const rows = exerciseRoutines(EXERCISE_GUIDES.deadlift, lang);
      expect(rows.length).toBeGreaterThan(0);
      rows.forEach(row => expect(row.exercise).toBe(messages[lang].defaultPlan.exercises.rdl));
      expect(withoutRest(rows)).toEqual(expected(messages[lang].defaultPlan.exercises.rdl, lang));
    });
  });

  it('en inglés salen los nombres ingleses de los planes y de los días', () => {
    const rows = exerciseRoutines(EXERCISE_GUIDES.squat, 'en');
    expect(rows.map(row => row.plan)).toContain(messages.en.routines.upperLower);
    expect(rows.map(row => row.day)).toContain(messages.en.routines.days.lowerA);
    expect(rows.map(row => row.day)).not.toContain(messages.es.routines.days.lowerA);
  });

  it('el descanso es el de la app: 120 si el ejercicio no tiene uno propio', () => {
    ROUTINES.forEach(routine =>
      routinePlan(routine, 'es').days.forEach(day => day.exercises.forEach(exercise => expect(exercise.rest).toBeUndefined())),
    );
    exerciseRoutines(EXERCISE_GUIDES.squat, 'es').forEach(row => expect(row.rest).toBe(DEFAULT_REST));
  });

  it('no devuelve nada si ninguna rutina lleva el ejercicio', () => {
    expect(exerciseRoutines([], 'es')).toEqual([]);
  });

  it('cada guía de ejercicio es una guía publicada', () => {
    Object.keys(EXERCISE_GUIDES).forEach(id => expect(GUIDE_IDS).toContain(id));
  });

  it('cada clave de las guías existe en los ejercicios de la app', () => {
    Object.values(EXERCISE_GUIDES).forEach(keys =>
      keys.forEach(key => expect(messages.es.defaultPlan.exercises).toHaveProperty(key)),
    );
  });
});

describe('exerciseGuideFor', () => {
  const names = (lang: 'es' | 'en') => messages[lang].defaultPlan.exercises;

  it('da la guía de cada ejercicio que la tiene, en los dos idiomas', () => {
    LANGS.forEach(lang => {
      const exercises = names(lang);
      expect(exerciseGuideFor(exercises.squat, lang)).toBe('squat');
      expect(exerciseGuideFor(exercises.gobletSquat, lang)).toBe('squat');
      expect(exerciseGuideFor(exercises.rdl, lang)).toBe('deadlift');
      expect(exerciseGuideFor(exercises.deadlift, lang)).toBe('deadlift');
      expect(exerciseGuideFor(exercises.bench, lang)).toBe('bench-press');
    });
  });

  it('no da guía a los ejercicios que no la tienen', () => {
    LANGS.forEach(lang => {
      const exercises = names(lang);
      expect(exerciseGuideFor(exercises.legPress, lang)).toBeUndefined();
      expect(exerciseGuideFor(exercises.incline, lang)).toBeUndefined();
      expect(exerciseGuideFor('', lang)).toBeUndefined();
    });
  });

  it('cada rutina tiene al menos un ejercicio con guía', () => {
    LANGS.forEach(lang => ALL_ROUTINES.forEach(routine => {
      const guided = routinePlan(routine, lang).days.flatMap(day => day.exercises).filter(exercise => exerciseGuideFor(exercise.name, lang));
      expect(guided.length, `${lang} ${routine}`).toBeGreaterThan(0);
    }));
  });
});
