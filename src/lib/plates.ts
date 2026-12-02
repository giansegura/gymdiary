import type { Unit } from './units.ts';

export const MAX_LOAD = 1000;

export const PLATES: Record<Unit, readonly number[]> = {
  kg: [25, 20, 15, 10, 5, 2.5, 1.25],
  lb: [45, 35, 25, 10, 5, 2.5],
};

export const BARS: Record<Unit, readonly number[]> = {
  kg: [20, 15],
  lb: [45, 35],
};

export const loadStep = (unit: Unit) => 2 * Math.min(...PLATES[unit]);

const CENTS = 100;

export type Loadable = { total: number; perSide: number[] };

export type PlateLoad =
  | { status: 'exact'; perSide: number[] }
  | { status: 'near'; below: Loadable; above?: Loadable }
  | { status: 'under'; bar: number };

const toCents = (value: number) => Math.round(value * CENTS);

export const isValidLoad = (total: number) => Number.isFinite(total) && total > 0 && total <= MAX_LOAD;

export const isValidBar = (bar: number) => Number.isFinite(bar) && bar >= 0 && bar < MAX_LOAD;

const cheapestSides = (plates: readonly number[], limit: number) => {
  const sizes = [...plates].map(toCents).filter(size => size > 0).sort((a, b) => b - a);
  const count = new Array<number>(limit + 1).fill(Infinity);
  const last = new Array<number>(limit + 1).fill(0);
  count[0] = 0;
  for (let reach = 1; reach <= limit; reach += 1) {
    for (const size of sizes) {
      if (size <= reach && count[reach - size] + 1 < count[reach]) {
        count[reach] = count[reach - size] + 1;
        last[reach] = size;
      }
    }
  }
  return { count, last };
};

const sideFor = (last: number[], reach: number) => {
  const side: number[] = [];
  for (let rest = reach; rest > 0; rest -= last[rest]) side.push(last[rest] / CENTS);
  return side.sort((a, b) => b - a);
};

export const loadBar = (total: number, bar: number, plates: readonly number[]): PlateLoad | null => {
  if (!isValidLoad(total) || !isValidBar(bar)) return null;
  const barCents = toCents(bar);
  const totalCents = toCents(total);
  if (totalCents < barCents) return { status: 'under', bar };
  const limit = Math.floor((toCents(MAX_LOAD) - barCents) / 2);
  const { count, last } = cheapestSides(plates, limit);
  const need = totalCents - barCents;
  const target = Math.floor(need / 2);
  if (need % 2 === 0 && count[target] !== Infinity) return { status: 'exact', perSide: sideFor(last, target) };
  const loadable = (reach: number): Loadable => ({ total: (barCents + reach * 2) / CENTS, perSide: sideFor(last, reach) });
  let below = target;
  while (count[below] === Infinity) below -= 1;
  let above = target + 1;
  while (above <= limit && count[above] === Infinity) above += 1;
  return { status: 'near', below: loadable(below), above: above <= limit ? loadable(above) : undefined };
};
