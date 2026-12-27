import { buildReferenceMap, type CompletedLesson } from './reference-map';

const lesson = (id: string, title = id): CompletedLesson => ({
  id,
  title,
  description: null,
  blockTitle: 'Bloque',
});

describe('ReferenceMap', () => {
  it('asigna L1…Ln en el orden recibido', () => {
    const map = buildReferenceMap([lesson('a'), lesson('b'), lesson('c')]);
    expect(map.entries().map(([reference]) => reference)).toEqual([
      'L1',
      'L2',
      'L3',
    ]);
    expect(map.resolve('L2')?.id).toBe('b');
  });

  it('traduce de ida y vuelta y no conoce lo que no se envió', () => {
    const map = buildReferenceMap([lesson('a'), lesson('b')]);
    for (const [reference, sent] of map.entries()) {
      expect(map.resolve(reference)).toBe(sent);
    }
    expect(map.resolve('L3')).toBeUndefined();
    expect(map.resolve('l1')).toBeUndefined();
    expect(map.resolve('a')).toBeUndefined();
    expect(map.resolve('__proto__')).toBeUndefined();
  });

  it('las referencias no se parecen a los identificadores reales', () => {
    const real = '3f2b8c1e-0000-4000-8000-000000000001';
    const map = buildReferenceMap([lesson(real)]);
    expect(map.entries()[0][0]).not.toContain(real);
    expect(map.resolve(real)).toBeUndefined();
  });

  it('dos mapas son independientes', () => {
    const first = buildReferenceMap([lesson('a'), lesson('b')]);
    const second = buildReferenceMap([lesson('z')]);
    expect(first.resolve('L2')?.id).toBe('b');
    expect(second.resolve('L2')).toBeUndefined();
    expect(second.resolve('L1')?.id).toBe('z');
  });
});
