import { describe, expect, it } from 'vitest';
import { LANGS } from '../i18n/langs.ts';
import { messages } from '../i18n/messages.ts';
import { defaultPlans } from './plan.ts';
import { ALL_ROUTINES, ROUTINES, isRoutineId, recommendedRoutine, routineOrder, routinePlan, type RoutineId } from './routines.ts';

const shape = (id: RoutineId) =>
  routinePlan(id, 'es').days.map(day => ({ id: day.id, exercises: day.exercises.map(e => e.id) }));

describe('routinePlan', () => {
  it('Full Body es el plan de siempre, con sus identificadores', () => {
    LANGS.forEach(lang => expect(routinePlan('full-body', lang)).toEqual(defaultPlans(lang).plans[0]));
    expect(routinePlan('full-body', 'es').id).toBe('plan1');
  });

  it('Torso-Pierna tiene identificadores fijos', () => {
    expect(routinePlan('upper-lower', 'es').id).toBe('upper-lower');
    expect(shape('upper-lower')).toEqual([
      { id: 'upper-lower-1', exercises: ['upper-lower-1-bench', 'upper-lower-1-row', 'upper-lower-1-ohp', 'upper-lower-1-latPulldown'] },
      { id: 'upper-lower-2', exercises: ['upper-lower-2-squat', 'upper-lower-2-rdl', 'upper-lower-2-lunge'] },
      { id: 'upper-lower-3', exercises: ['upper-lower-3-incline', 'upper-lower-3-cableRow', 'upper-lower-3-lateral', 'upper-lower-3-curl'] },
      { id: 'upper-lower-4', exercises: ['upper-lower-4-legPress', 'upper-lower-4-hipthrust', 'upper-lower-4-legCurl'] },
    ]);
  });

  it('Push-Pull-Legs tiene identificadores fijos', () => {
    expect(routinePlan('push-pull-legs', 'es').id).toBe('push-pull-legs');
    expect(shape('push-pull-legs')).toEqual([
      {
        id: 'push-pull-legs-1',
        exercises: ['bench', 'ohp', 'incline', 'lateral', 'tricep'].map(key => `push-pull-legs-1-${key}`),
      },
      {
        id: 'push-pull-legs-2',
        exercises: ['pullup', 'row', 'facepull', 'curl', 'hammer'].map(key => `push-pull-legs-2-${key}`),
      },
      {
        id: 'push-pull-legs-3',
        exercises: ['squat', 'rdl', 'legPress', 'legCurl', 'calfRaise'].map(key => `push-pull-legs-3-${key}`),
      },
    ]);
  });

  it('5x5 tiene identificadores fijos', () => {
    expect(routinePlan('five-by-five', 'es').id).toBe('five-by-five');
    expect(shape('five-by-five')).toEqual([
      { id: 'five-by-five-1', exercises: ['squat', 'bench', 'row'].map(key => `five-by-five-1-${key}`) },
      { id: 'five-by-five-2', exercises: ['squat', 'ohp', 'deadlift'].map(key => `five-by-five-2-${key}`) },
    ]);
  });

  it('Principiante tiene identificadores fijos', () => {
    expect(routinePlan('beginner', 'es').id).toBe('beginner');
    expect(shape('beginner')).toEqual([
      { id: 'beginner-1', exercises: ['legPress', 'bench', 'latPulldown', 'legCurl', 'plank'].map(key => `beginner-1-${key}`) },
      { id: 'beginner-2', exercises: ['gobletSquat', 'rdl', 'ohp', 'cableRow'].map(key => `beginner-2-${key}`) },
    ]);
  });

  it('Enfoque glúteo tiene identificadores fijos', () => {
    expect(routinePlan('glute-focus', 'es').id).toBe('glute-focus');
    expect(shape('glute-focus')).toEqual([
      { id: 'glute-focus-1', exercises: ['squat', 'hipthrust', 'bulgarian', 'abduction'].map(key => `glute-focus-1-${key}`) },
      { id: 'glute-focus-2', exercises: ['latPulldown', 'incline', 'cableRow', 'lateral', 'plank'].map(key => `glute-focus-2-${key}`) },
      { id: 'glute-focus-3', exercises: ['rdl', 'lunge', 'legCurl', 'hipthrust'].map(key => `glute-focus-3-${key}`) },
    ]);
  });

  it('5x5 hace 5 series de 5 con 3 minutos de descanso, salvo el peso muerto, que es una serie', () => {
    const exercises = routinePlan('five-by-five', 'es').days.flatMap(d => d.exercises);
    expect(exercises.map(e => [e.sets, e.reps, e.rest])).toEqual([
      [5, '5', 180], [5, '5', 180], [5, '5', 180], [5, '5', 180], [5, '5', 180], [1, '5', 180],
    ]);
  });

  it('las rutinas de 3 series no llevan descanso propio', () => {
    ROUTINES.filter(id => id !== 'full-body').forEach(id => {
      routinePlan(id, 'es').days.flatMap(d => d.exercises).forEach(ex => {
        expect(ex.sets).toBe(3);
        expect('rest' in ex).toBe(false);
      });
    });
  });

  it('los identificadores son los mismos en los dos idiomas', () => {
    ALL_ROUTINES.forEach(id => {
      const ids = (lang: 'es' | 'en') => routinePlan(id, lang).days.flatMap(d => [d.id, ...d.exercises.map(e => e.id)]);
      expect(ids('en')).toEqual(ids('es'));
    });
  });

  it('ningún identificador de plan, día ni ejercicio se repite entre todas', () => {
    const ids = ALL_ROUTINES.flatMap(id => {
      const plan = routinePlan(id, 'es');
      return [plan.id, ...plan.days.flatMap(d => [d.id, ...d.exercises.map(e => e.id)])];
    });
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('todos los nombres, etiquetas y repeticiones están llenos en los dos idiomas', () => {
    LANGS.forEach(lang => ALL_ROUTINES.forEach(id => {
      const plan = routinePlan(id, lang);
      expect(plan.name.trim()).not.toBe('');
      plan.days.forEach(day => {
        expect(day.label.trim()).not.toBe('');
        expect(day.exercises.length).toBeGreaterThan(0);
        day.exercises.forEach(ex => {
          expect(ex.name.trim()).not.toBe('');
          expect(ex.reps.trim()).not.toBe('');
          expect(ex.sets).toBeGreaterThan(0);
        });
      });
    }));
  });

  it('los nombres salen del idioma pedido', () => {
    expect(routinePlan('upper-lower', 'es').name).toBe(messages.es.routines.upperLower);
    expect(routinePlan('upper-lower', 'en').name).toBe('Upper/Lower');
    expect(routinePlan('push-pull-legs', 'en').days.map(d => d.label)).toEqual(['Push', 'Pull', 'Legs']);
  });

  it('los nombres nuevos salen del idioma pedido', () => {
    expect(routinePlan('five-by-five', 'en').days.map(d => d.label)).toEqual(['Workout A', 'Workout B']);
    expect(routinePlan('glute-focus', 'es').name).toBe('Enfoque glúteo');
    expect(routinePlan('glute-focus', 'en').days[0].label).toBe('Glutes & quads');
    expect(routinePlan('beginner', 'es').days[1].exercises[0].name).toBe('Sentadilla goblet');
  });

  it('solo las dominadas se pueden hacer con peso corporal', () => {
    const bodyweight = routinePlan('push-pull-legs', 'es').days.flatMap(d => d.exercises).filter(e => e.allowBW);
    expect(bodyweight.map(e => e.id)).toEqual(['push-pull-legs-2-pullup']);
    expect(routinePlan('upper-lower', 'es').days.flatMap(d => d.exercises).some(e => e.allowBW)).toBe(false);
  });

  it('las zancadas llevan sus repeticiones por pierna en cada idioma', () => {
    expect(routinePlan('upper-lower', 'es').days[1].exercises[2].reps).toBe('10/pierna');
    expect(routinePlan('upper-lower', 'en').days[1].exercises[2].reps).toBe('10/leg');
  });
});

describe('isRoutineId', () => {
  it('acepta solo los identificadores de las rutinas', () => {
    ALL_ROUTINES.forEach(id => expect(isRoutineId(id)).toBe(true));
    ['toString', '__proto__', '', 'plan1', 'Full-Body', undefined, 3].forEach(value => expect(isRoutineId(value)).toBe(false));
  });
});

describe('recommendedRoutine y routineOrder', () => {
  it('recomienda según los días', () => {
    expect([2, 3, 4, 5, 6].map(recommendedRoutine)).toEqual([
      'full-body', 'full-body', 'upper-lower', 'push-pull-legs', 'push-pull-legs',
    ]);
  });

  it('pone primera la recomendada y no repite ninguna', () => {
    [2, 3, 4, 5, 6].forEach(days => {
      const order = routineOrder(days);
      expect(order[0]).toBe(recommendedRoutine(days));
      expect([...order].sort()).toEqual([...ROUTINES].sort());
    });
  });
});
