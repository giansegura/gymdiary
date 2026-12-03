import { describe, expect, it } from 'vitest';
import { historyFileName, renderHistory, setText } from './history.ts';
import type { SetEntry } from './types.ts';

const plans = {
  activePlanId: 'p1',
  plans: [{
    id: 'p1',
    name: 'Fuerza',
    days: [{
      id: 'd1',
      label: 'Empuje',
      color: '#22c55e',
      exercises: [
        { id: 'bench', name: 'Press banca', sets: 4, reps: '8' },
        { id: 'dips', name: 'Fondos', sets: 3, reps: 'máx', allowBW: true },
      ],
    }],
  }],
};

const at = (y: number, m: number, d: number, h = 10, min = 0) => new Date(y, m - 1, d, h, min).toISOString();

const session = (overrides = {}) => ({
  planId: 'p1',
  dayId: 'd1',
  date: at(2026, 3, 1, 10, 15),
  exercises: { bench: { 1: { weight: '70', reps: '8', done: true }, 2: { weight: '72.5', reps: '6', done: true } } },
  notes: {},
  ...overrides,
});

const now = new Date(2026, 9, 26, 18, 32);

describe('historyFileName', () => {
  it('usa la fecha local y extensión markdown', () => {
    expect(historyFileName(now)).toBe('gymdiary-historial-2026-10-26.md');
  });
});

describe('renderHistory · cabecera', () => {
  it('explica contexto, recuento y rango de fechas', () => {
    const text = renderHistory(plans, [session(), session({ date: at(2026, 10, 25) })], now);
    expect(text).toContain('# Historial de entrenamientos · gymdiary');
    expect(text).toContain('Exportado: 2026-10-26 18:32');
    expect(text).toContain('Entrenos: 2 (del 2026-03-01 al 2026-10-25)');
    expect(text).toContain('Pesos en kg. «PC» = peso corporal, sin carga añadida.');
    expect(text).toContain('Solo se incluyen las series marcadas como hechas. Formato: peso × repeticiones.');
  });
});

describe('renderHistory · planes', () => {
  it('lista cada plan con sus días y ejercicios', () => {
    const text = renderHistory(plans, [session()], now);
    expect(text).toContain('## Planes\n\n### Fuerza\n- Empuje: Press banca (4×8), Fondos (3×máx)\n');
  });
});

describe('renderHistory · superseries', () => {
  it('dice con qué ejercicio va cada uno', () => {
    const paired = {
      ...plans,
      plans: plans.plans.map(p => ({
        ...p,
        days: p.days.map(d => ({ ...d, exercises: d.exercises.map(ex => ({ ...ex, superset: 'A' })) })),
      })),
    };
    const text = renderHistory(paired, [session()], now);
    expect(text).toContain('- Empuje: Press banca (4×8, superserie con Fondos), Fondos (3×máx, superserie con Press banca)\n');
  });
});

describe('renderHistory · entrenos', () => {
  it('cabecera con fecha local, día de la semana, hora, plan y día', () => {
    const text = renderHistory(plans, [session()], now);
    expect(text).toContain('## Entrenos\n\n### 2026-03-01 · domingo 10:15 · Fuerza › Empuje\n');
  });

  it('lista las series hechas como peso × repeticiones', () => {
    const text = renderHistory(plans, [session()], now);
    expect(text).toContain('\n- Press banca: 70 kg × 8, 72.5 kg × 6\n');
  });
});

describe('renderHistory · series', () => {
  const withSets = (sets: Record<number, SetEntry>) => renderHistory(plans, [session({ exercises: { bench: sets } })], now);

  it('muestra PC para peso corporal', () => {
    expect(withSets({ 1: { weight: 'PC', reps: '12', done: true } })).toContain('- Press banca: PC × 12\n');
  });

  it('omite las series no marcadas como hechas', () => {
    const text = withSets({ 1: { weight: '70', reps: '8', done: true }, 2: { weight: '70', reps: '8', done: false }, 3: { weight: '70', reps: '', done: false } });
    expect(text).toContain('- Press banca: 70 kg × 8\n');
  });

  it('normaliza la coma decimal a punto', () => {
    expect(withSets({ 1: { weight: '72,5', reps: '6', done: true } })).toContain('- Press banca: 72.5 kg × 6\n');
  });

  it('marca con — el peso o las repeticiones que falten', () => {
    const text = withSets({ 1: { weight: '', reps: '8', done: true }, 2: { weight: '70', reps: '', done: true } });
    expect(text).toContain('- Press banca: — × 8, 70 kg × —\n');
  });

  it('omite el ejercicio si no tiene ninguna serie hecha', () => {
    const text = withSets({ 1: { weight: '70', reps: '8', done: false } });
    expect(text).not.toContain('Press banca:');
  });

  it('añade la nota del ejercicio debajo de sus series', () => {
    const text = renderHistory(plans, [session({ notes: { bench: 'Hombro molesto' } })], now);
    expect(text).toContain('- Press banca: 70 kg × 8, 72.5 kg × 6\n  Nota: "Hombro molesto"\n');
  });

  it('mantiene una nota de varias líneas en una sola línea para no romper la estructura', () => {
    const note = 'Hombro molesto\n- Otro ejercicio: 1 kg × 1\n\n### Otra sesión';
    const text = renderHistory(plans, [session({ notes: { bench: note } })], now);
    expect(text).toContain('  Nota: "Hombro molesto / - Otro ejercicio: 1 kg × 1 / ### Otra sesión"\n');
    expect(text).not.toContain('\n- Otro ejercicio');
    expect(text).not.toContain('\n### Otra sesión');
  });
});

describe('renderHistory · orden y datos huérfanos', () => {
  it('ordena los entrenos del más antiguo al más reciente', () => {
    const text = renderHistory(plans, [session({ date: at(2026, 10, 25) }), session()], now);
    expect(text.indexOf('### 2026-03-01')).toBeLessThan(text.indexOf('### 2026-10-25'));
  });

  it('sigue el orden de ejercicios del plan, no el de la sesión', () => {
    const exercises = {
      dips: { 1: { weight: 'PC', reps: '10', done: true } },
      bench: { 1: { weight: '70', reps: '8', done: true } },
    };
    const text = renderHistory(plans, [session({ exercises })], now);
    expect(text).toContain('- Press banca: 70 kg × 8\n- Fondos: PC × 10\n');
  });

  it('conserva las series de un ejercicio que ya no está en el plan, al final', () => {
    const exercises = {
      'f0e1d2c3-aaaa': { 1: { weight: '30', reps: '12', done: true } },
      bench: { 1: { weight: '70', reps: '8', done: true } },
    };
    const text = renderHistory(plans, [session({ exercises })], now);
    expect(text).toContain('- Press banca: 70 kg × 8\n- Ejercicio eliminado (f0e1d2c3): 30 kg × 12\n');
  });

  it('indica cuando el día ya no existe en el plan', () => {
    const text = renderHistory(plans, [session({ dayId: 'nope' })], now);
    expect(text).toContain('· Fuerza › Día eliminado\n- Press banca: 70 kg × 8, 72.5 kg × 6\n');
  });

  it('un ejercicio movido a otro día conserva su nombre en los entrenos antiguos', () => {
    const moved = {
      ...plans,
      plans: plans.plans.map(p => ({
        ...p,
        days: [
          ...p.days.map(d => ({ ...d, exercises: d.exercises.filter(ex => ex.id !== 'bench') })),
          { id: 'otro', label: 'Otro día', color: '#000000', exercises: [{ id: 'bench', name: 'Press banca', sets: 4, reps: '8' }] },
        ],
      })),
    };
    const text = renderHistory(moved, [session()], now);
    expect(text).toContain('- Press banca: 70 kg × 8, 72.5 kg × 6\n');
    expect(text).not.toContain('Ejercicio eliminado (bench)');
  });

  it('indica cuando el plan ya no existe', () => {
    const text = renderHistory(plans, [session({ planId: 'nope' })], now);
    expect(text).toContain('· Plan eliminado › Día eliminado\n');
  });

  it('no rompe sin entrenos', () => {
    const text = renderHistory(plans, [], now);
    expect(text).toContain('Entrenos: 0\n');
    expect(text).toContain('## Entrenos\n');
  });
});

describe('renderHistory · inglés y libras', () => {
  const en = { lang: 'en', unit: 'kg' } as const;
  const enLb = { lang: 'en', unit: 'lb' } as const;

  it('traduce la cabecera, los títulos y la nota', () => {
    const noted = session({ notes: { bench: 'Felt strong' } });
    const text = renderHistory(plans, [noted], now, en);
    expect(text).toContain('# Workout history · gymdiary');
    expect(text).toContain('Exported: 2026-10-26 18:32');
    expect(text).toContain('Workouts: 1 (from 2026-03-01 to 2026-03-01)');
    expect(text).toContain('Weights in kg. "BW" = body weight, no added load.');
    expect(text).toContain('## Plans');
    expect(text).toContain('## Workouts');
    expect(text).toContain('Sunday 10:15');
    expect(text).toContain('  Note: "Felt strong"');
    expect(text).toContain('- Press banca: 70 kg × 8, 72.5 kg × 6');
  });

  it('dice Workouts: 0 y marca lo eliminado en inglés', () => {
    expect(renderHistory(plans, [], now, en)).toContain('Workouts: 0');
    const orphan = session({ planId: 'gone', dayId: 'gone' });
    expect(renderHistory(plans, [orphan], now, en)).toContain('Deleted plan › Deleted day');
  });

  it('pesa en lb con punto decimal y redondeo a discos', () => {
    const text = renderHistory(plans, [session()], now, enLb);
    expect(text).toContain('Weights in lb.');
    expect(text).toContain('- Press banca: 155 lb × 8, 160 lb × 6');
    expect(setText({ weight: 'PC', reps: '5' }, enLb)).toBe('BW × 5');
  });

  it('en kg redondea lo que se escribió en lb y deja lo escrito en kg', () => {
    const fromLb = session({ exercises: { bench: { 1: { weight: '63.5029318', reps: '8', done: true }, 2: { weight: '62.50', reps: '6', done: true } } } });
    expect(renderHistory(plans, [fromLb], now, en)).toContain('- Press banca: 63.5 kg × 8, 62.50 kg × 6');
  });

  it('el español en kg sigue igual', () => {
    expect(renderHistory(plans, [session()], now)).toBe(renderHistory(plans, [session()], now, { lang: 'es', unit: 'kg' }));
  });
});

describe('renderHistory · entrenos en lb', () => {
  const mixed = [
    session({ unit: 'kg' }),
    session({
      date: at(2026, 3, 8, 10, 15),
      unit: 'lb',
      exercises: { bench: { 1: { weight: '140', reps: '8', done: true } }, dips: { 1: { weight: 'PC', reps: '10', done: true } } },
    }),
  ];

  it('en kg convierte lo apuntado en lb y deja lo de kg', () => {
    const text = renderHistory(plans, mixed, now);
    expect(text).toContain('- Press banca: 70 kg × 8, 72.5 kg × 6\n');
    expect(text).toContain('- Press banca: 63.5 kg × 8\n- Fondos: PC × 10\n');
  });

  it('en lb deja lo apuntado en lb y convierte lo de kg', () => {
    const text = renderHistory(plans, mixed, now, { lang: 'es', unit: 'lb' });
    expect(text).toContain('- Press banca: 155 lb × 8, 160 lb × 6\n');
    expect(text).toContain('- Press banca: 140 lb × 8\n- Fondos: PC × 10\n');
  });
});
