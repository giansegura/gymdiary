import { describe, expect, it } from 'vitest';
import { MAX_SAVED_REST_SECONDS, NO_REST, resumeRest } from './rest.ts';

const workoutStartedAt = 1_700_000_000_000;
const startedAt = workoutStartedAt + 60_000;
const now = startedAt + 45_000;

const saved = { workoutStartedAt, startedAt, alertSeconds: 90 };

describe('resumeRest', () => {
  it('recupera la hora de inicio y el aviso', () => {
    expect(resumeRest(saved, workoutStartedAt, now)).toEqual({ startedAt, alertSeconds: 90 });
  });

  it.each([15, 900, null])('admite el aviso %s', (alertSeconds) => {
    expect(resumeRest({ ...saved, alertSeconds }, workoutStartedAt, now)).toEqual({ startedAt, alertSeconds });
  });

  it('ignora el descanso de otro entreno', () => {
    expect(resumeRest(saved, workoutStartedAt + 1, now)).toBe(NO_REST);
  });

  it('recupera un descanso de hace una hora justa', () => {
    const later = startedAt + MAX_SAVED_REST_SECONDS * 1000;
    expect(resumeRest(saved, workoutStartedAt, later)).toEqual({ startedAt, alertSeconds: 90 });
  });

  it('ignora un descanso de hace más de una hora', () => {
    const later = startedAt + MAX_SAVED_REST_SECONDS * 1000 + 1;
    expect(resumeRest(saved, workoutStartedAt, later)).toBe(NO_REST);
  });

  it('admite que empiece a la vez que el entreno y que se lea en el mismo instante', () => {
    const value = { ...saved, startedAt: workoutStartedAt };
    expect(resumeRest(value, workoutStartedAt, workoutStartedAt)).toEqual({ startedAt: workoutStartedAt, alertSeconds: 90 });
  });

  it('ignora un inicio en el futuro', () => {
    expect(resumeRest(saved, workoutStartedAt, startedAt - 1)).toBe(NO_REST);
  });

  it('ignora un inicio anterior al del entreno', () => {
    expect(resumeRest({ ...saved, startedAt: workoutStartedAt - 1 }, workoutStartedAt, now)).toBe(NO_REST);
  });

  it.each([
    ['no hay nada', null],
    ['es una lista', [saved]],
    ['es un texto', 'descanso'],
    ['no tiene el inicio del entreno', { startedAt, alertSeconds: 90 }],
    ['el inicio del entreno es un texto', { ...saved, workoutStartedAt: String(workoutStartedAt) }],
    ['no tiene inicio', { workoutStartedAt, alertSeconds: 90 }],
    ['el inicio es un texto', { ...saved, startedAt: String(startedAt) }],
    ['el inicio es nulo', { ...saved, startedAt: null }],
    ['el inicio no es un número', { ...saved, startedAt: NaN }],
    ['el aviso es demasiado corto', { ...saved, alertSeconds: 5 }],
    ['el aviso es demasiado largo', { ...saved, alertSeconds: 901 }],
    ['el aviso tiene decimales', { ...saved, alertSeconds: 60.5 }],
    ['el aviso es un texto', { ...saved, alertSeconds: '60' }],
    ['no tiene aviso', { workoutStartedAt, startedAt }],
  ])('si %s no hay descanso', (_, value) => {
    expect(resumeRest(value, workoutStartedAt, now)).toBe(NO_REST);
  });
});
