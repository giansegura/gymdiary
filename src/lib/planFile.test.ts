import { describe, expect, it } from 'vitest';
import { createBackup } from './backup.ts';
import { PALETTE } from './plan.ts';
import {
  PLAN_INSTRUCTIONS,
  createPlanFile,
  parsePlanFile,
  planFileName,
  planHistory,
  planInstructions,
  readPlanFile,
} from './planFile.ts';
import type { ParsedPlanFile, Session, Workout } from './types.ts';

type PlanOk = Extract<ParsedPlanFile, { ok: true }>;

const now = new Date(2026, 10, 10, 9, 5);

const plan = {
  id: 'p1',
  name: 'Torso',
  days: [{
    id: 'd1',
    label: 'Torso',
    color: '#22c55e',
    exercises: [{ id: 'e1', name: 'Press banca', sets: 3, reps: '8', allowBW: false, notes: '' }],
  }],
};

const session = (date: Date, exercises: Workout, { planId = 'p1', dayId = 'd1', notes = {} } = {}): Session => ({
  planId,
  dayId,
  date: date.toISOString(),
  exercises,
  notes,
});

const done = (weight: string, reps: string) => ({ weight, reps, done: true });

describe('createPlanFile', () => {
  it('envuelve el plan con app, kind, versión, fecha e instrucciones', () => {
    expect(createPlanFile(plan, [], now)).toEqual({
      app: 'gymdiary',
      kind: 'plan',
      version: 3,
      exportedAt: now.toISOString(),
      instructions: PLAN_INSTRUCTIONS,
      plan,
      history: [],
    });
  });

  it('las instrucciones explican los ids', () => {
    expect(PLAN_INSTRUCTIONS).toContain('conserva su «id»');
    expect(PLAN_INSTRUCTIONS).toContain('no le pongas «id»');
  });

  it('las instrucciones explican el descanso y las superseries', () => {
    expect(PLAN_INSTRUCTIONS).toContain('«rest» (opcional): segundos de descanso');
    expect(PLAN_INSTRUCTIONS).toContain('de 15 a 900');
    expect(PLAN_INSTRUCTIONS).toContain('«superset» (opcional)');
    expect(PLAN_INSTRUCTIONS).toContain('que llevan el mismo valor se hacen en superserie');
  });
});

describe('planHistory', () => {
  it('historial legible solo de ese plan', () => {
    const sessions = [
      session(new Date(2026, 2, 1, 10, 15), {
        e1: { 1: done('62,5', '6'), 2: done('PC', '10'), 3: { weight: '70', reps: '5', done: false } },
      }, { notes: { e1: 'Buenas\nsensaciones' } }),
      session(new Date(2026, 2, 2, 10, 15), { e1: { 1: done('80', '5') } }, { planId: 'p2' }),
    ];
    expect(planHistory(plan, sessions)).toEqual([{
      date: '2026-03-01 10:15',
      day: 'Torso',
      dayId: 'd1',
      exercises: [{ id: 'e1', name: 'Press banca', sets: ['62.5 kg × 6', 'PC × 10'], note: 'Buenas / sensaciones' }],
    }]);
  });

  it('ordena del más antiguo al más reciente', () => {
    const sessions = [
      session(new Date(2026, 2, 5, 10, 0), { e1: { 1: done('65', '8') } }),
      session(new Date(2026, 2, 1, 10, 0), { e1: { 1: done('60', '8') } }),
    ];
    expect(planHistory(plan, sessions).map(entry => entry.date)).toEqual(['2026-03-01 10:00', '2026-03-05 10:00']);
  });

  it('ejercicios y días eliminados', () => {
    const sessions = [session(new Date(2026, 2, 1, 10, 0), { abcdef123456: { 1: done('40', '10') } }, { dayId: 'dx' })];
    expect(planHistory(plan, sessions)).toEqual([{
      date: '2026-03-01 10:00',
      day: 'Día eliminado',
      dayId: 'dx',
      exercises: [{ id: 'abcdef123456', name: 'Ejercicio eliminado (abcdef12)', sets: ['40 kg × 10'] }],
    }]);
  });

  it('nombra los ejercicios que se movieron a otro día', () => {
    const moved = { ...plan, days: [{ ...plan.days[0], exercises: [] }, { id: 'd2', label: 'Pierna', color: '#eab308', exercises: [plan.days[0].exercises[0]] }] };
    const sessions = [session(new Date(2026, 2, 1, 10, 0), { e1: { 1: done('60', '8') } })];
    expect(planHistory(moved, sessions)[0].exercises).toEqual([{ id: 'e1', name: 'Press banca', sets: ['60 kg × 8'] }]);
  });

  it('omite ejercicios sin series hechas', () => {
    const sessions = [session(new Date(2026, 2, 1, 10, 0), { e1: { 1: { weight: '60', reps: '8', done: false } } })];
    expect(planHistory(plan, sessions)[0].exercises).toEqual([]);
  });
});

describe('planFileName', () => {
  it('nombre de archivo', () => {
    expect(planFileName({ name: 'Torso / Pierna' }, now)).toBe('gymdiary-plan-torso-pierna-2026-11-10.json');
    expect(planFileName({ name: 'Fuerza 5×5' }, now)).toBe('gymdiary-plan-fuerza-5-5-2026-11-10.json');
    expect(planFileName({ name: '' }, now)).toBe('gymdiary-plan-plan-2026-11-10.json');
  });
});

const fileText = (overrides = {}) => JSON.stringify({ ...createPlanFile(plan, [], now), ...overrides });

const withPlan = (patch: Record<string, unknown>) => fileText({ plan: { ...plan, ...patch } });

const withDay = (patch: Record<string, unknown>) => withPlan({ days: [{ ...plan.days[0], ...patch }] });

const withExercise = (patch: Record<string, unknown>) => withDay({ exercises: [{ ...plan.days[0].exercises[0], ...patch }] });

describe('parsePlanFile', () => {
  it('acepta lo que exporta createPlanFile', () => {
    const sessions = [session(new Date(2026, 2, 1, 10, 0), { e1: { 1: done('60', '8') } })];
    expect(parsePlanFile(JSON.stringify(createPlanFile(plan, sessions, now)))).toEqual({ ok: true, plan });
  });

  it('acepta un plan con app gymdiary y otro de la app anterior, con app reps', () => {
    expect(parsePlanFile(fileText({ app: 'gymdiary' }))).toEqual({ ok: true, plan });
    expect(parsePlanFile(fileText({ app: 'reps' }))).toEqual({ ok: true, plan });
  });

  it('acepta un archivo sin history ni instructions', () => {
    expect(parsePlanFile(fileText({ history: undefined, instructions: undefined }))).toEqual({ ok: true, plan });
  });

  it('acepta JSON con BOM o entre vallas de código', () => {
    const json = fileText();
    expect(parsePlanFile(`\uFEFF${json}`)).toEqual({ ok: true, plan });
    expect(parsePlanFile(`\`\`\`json\n${json}\n\`\`\``)).toEqual({ ok: true, plan });
    expect(parsePlanFile(`  \`\`\`\n${json}\n\`\`\`\n`)).toEqual({ ok: true, plan });
  });

  it('arregla tipos sueltos', () => {
    const text = withPlan({
      days: [
        { ...plan.days[0], exercises: [{ id: 'e1', name: 'Press', sets: '4', reps: 8 }] },
        { label: 'Pierna', exercises: [] },
      ],
    });
    const result = parsePlanFile(text) as PlanOk;
    expect(result.ok).toBe(true);
    expect(result.plan.days[0].exercises[0]).toEqual({ id: 'e1', name: 'Press', sets: 4, reps: '8', allowBW: false, notes: '' });
    const newDay = result.plan.days[1];
    expect(typeof newDay.id).toBe('string');
    expect(newDay.id).not.toBe('');
    expect(PALETTE).toContain(newDay.color);
    expect(newDay.color).not.toBe(plan.days[0].color);
  });

  it('notas null cuentan como vacías', () => {
    expect(parsePlanFile(withExercise({ notes: null }))).toEqual({ ok: true, plan });
  });

  it('convierte allowBW a booleano', () => {
    expect((parsePlanFile(withExercise({ allowBW: 1 })) as PlanOk).plan.days[0].exercises[0].allowBW).toBe(true);
  });

  it('da ids nuevos a lo que llega sin id', () => {
    const result = parsePlanFile(withPlan({ id: undefined, days: [{ label: 'D', exercises: [{ name: 'S', sets: 3, reps: '8' }] }] })) as PlanOk;
    expect(result.ok).toBe(true);
    expect(typeof result.plan.id).toBe('string');
    expect(typeof result.plan.days[0].id).toBe('string');
    expect(typeof result.plan.days[0].exercises[0].id).toBe('string');
  });

  it('conserva el descanso y la superserie, y arregla sus tipos', () => {
    const first = (patch: Record<string, unknown>) => (parsePlanFile(withExercise(patch)) as PlanOk).plan.days[0].exercises[0];
    expect(first({ rest: 90, superset: 'A' })).toMatchObject({ rest: 90, superset: 'A' });
    expect(first({ rest: '60', superset: 1 })).toMatchObject({ rest: 60, superset: '1' });
    expect(first({ superset: ' A ' }).superset).toBe('A');
  });

  it('descanso o superserie vacíos cuentan como ausentes', () => {
    expect(parsePlanFile(withExercise({ rest: null, superset: '' }))).toEqual({ ok: true, plan });
    expect(parsePlanFile(withExercise({ rest: '', superset: '  ' }))).toEqual({ ok: true, plan });
  });

  it('acepta un plan sin días', () => {
    expect(parsePlanFile(withPlan({ days: undefined }))).toEqual({ ok: true, plan: { ...plan, days: [] } });
  });

  it('quita campos desconocidos', () => {
    const text = withPlan({
      extra: 1,
      days: [{ ...plan.days[0], extra: 1, exercises: [{ ...plan.days[0].exercises[0], extra: 1 }] }],
    });
    expect(parsePlanFile(text)).toEqual({ ok: true, plan });
  });

  it.each([
    ['sets cero', withExercise({ sets: 0 })],
    ['sets desmesurado', withExercise({ sets: 101 })],
    ['sets con decimales', withExercise({ sets: '3.5' })],
    ['ejercicio sin nombre', withExercise({ name: undefined })],
    ['día sin etiqueta', withDay({ label: undefined })],
    ['plan sin nombre', withPlan({ name: undefined })],
    ['notas no texto', withExercise({ notes: 5 })],
    ['descanso demasiado corto', withExercise({ rest: 5 })],
    ['descanso demasiado largo', withExercise({ rest: 901 })],
    ['descanso que no es un número', withExercise({ rest: 'mucho' })],
    ['superserie que no es texto', withExercise({ superset: {} })],
    ['days no array', withPlan({ days: {} })],
    ['plan ausente', fileText({ plan: undefined })],
  ])('rechaza planes rotos: %s', (_label, text) => {
    expect(parsePlanFile(text)).toEqual({ ok: false, reason: 'invalid' });
  });

  it.each([
    ['texto no JSON', 'no es json'],
    ['otro JSON', '{"hola":1}'],
    ['otra app', fileText({ app: 'otra' })],
    ['null', 'null'],
    ['versión 0', fileText({ version: 0 })],
    ['versión no entera', fileText({ version: '2' })],
  ])('rechaza lo que no es un plan: %s', (_label, text) => {
    expect(parsePlanFile(text)).toEqual({ ok: false, reason: 'invalid' });
  });

  it('reconoce una copia completa', () => {
    const plansState = { activePlanId: 'p1', plans: [plan] };
    expect(parsePlanFile(JSON.stringify(createBackup(plansState, [], now)))).toEqual({ ok: false, reason: 'backup' });
    expect(parsePlanFile(JSON.stringify({ ...createBackup(plansState, [], now), app: 'reps' }))).toEqual({ ok: false, reason: 'backup' });
  });

  it('versión más nueva', () => {
    expect(parsePlanFile(fileText({ version: 4 }))).toEqual({ ok: false, reason: 'newer' });
  });
});

describe('readPlanFile', () => {
  it('lee y valida el archivo', async () => {
    const file = new File([fileText()], 'plan.json', { type: 'application/json' });
    expect(await readPlanFile(file)).toEqual({ ok: true, plan });
  });

  it('un archivo ilegible no es válido', async () => {
    const file = { text: () => Promise.reject(new Error('boom')) };
    expect(await readPlanFile(file)).toEqual({ ok: false, reason: 'invalid' });
  });
});

describe('plan en inglés y en libras', () => {
  const enLb = { lang: 'en', unit: 'lb' } as const;
  const sessions = [session(new Date(2026, 2, 1, 10, 15), { e1: { 1: done('62.5', '6'), 2: done('PC', '10') } })];

  it('las instrucciones salen en el idioma de la app y llevan los mismos límites', () => {
    const file = createPlanFile(plan, [], now, { lang: 'en', unit: 'kg' });
    expect(file.instructions).toBe(planInstructions('en'));
    expect(file.instructions).toContain('keep its "id"');
    expect(file.instructions).toContain('a whole number from 15 to 900');
    expect(planInstructions('es')).toBe(PLAN_INSTRUCTIONS);
  });

  it('el historial usa BW y la unidad que se ve', () => {
    expect(planHistory(plan, sessions, enLb)[0].exercises[0].sets).toEqual(['137.5 lb × 6', 'BW × 10']);
    expect(planHistory(plan, sessions)[0].exercises[0].sets).toEqual(['62.5 kg × 6', 'PC × 10']);
  });
});

describe('planHistory · entrenos en lb', () => {
  const mixed: Session[] = [
    { ...session(new Date(2026, 2, 1, 10, 0), { e1: { 1: done('62.5', '8') } }), unit: 'kg' },
    { ...session(new Date(2026, 2, 8, 10, 0), { e1: { 1: done('140', '8'), 2: done('PC', '6') } }), unit: 'lb' },
  ];

  it.each([
    ['kg', ['62.5 kg × 8'], ['63.5 kg × 8', 'PC × 6']],
    ['lb', ['137.5 lb × 8'], ['140 lb × 8', 'PC × 6']],
  ] as const)('los enseña en %s', (unit, first, second) => {
    const history = planHistory(plan, mixed, { lang: 'es', unit });
    expect(history.map(entry => entry.exercises[0].sets)).toEqual([first, second]);
  });
});
