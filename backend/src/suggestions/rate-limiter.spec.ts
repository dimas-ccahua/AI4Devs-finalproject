import { GenerationLock } from './generation-lock';
import { RateLimiter } from './rate-limiter';

describe('RateLimiter', () => {
  let now: number;
  const clock = () => now;
  beforeEach(() => {
    now = 1_000_000;
  });

  it('admite hasta el máximo y rechaza el siguiente con el tiempo restante', () => {
    const limiter = new RateLimiter(3, 60_000, clock);
    for (let i = 0; i < 3; i++) {
      expect(limiter.hasRoom()).toBe(true);
      limiter.reserve();
    }
    expect(limiter.hasRoom()).toBe(false);
    expect(limiter.retryAfterSeconds()).toBe(60);
    now += 15_500;
    expect(limiter.retryAfterSeconds()).toBe(45);
  });

  it('redondea hacia arriba y nunca devuelve menos de 1', () => {
    const limiter = new RateLimiter(1, 60_000, clock);
    limiter.reserve();
    now += 59_900;
    expect(limiter.retryAfterSeconds()).toBe(1);
  });

  it('una ventana nueva pone el contador a cero', () => {
    const limiter = new RateLimiter(1, 60_000, clock);
    limiter.reserve();
    expect(limiter.hasRoom()).toBe(false);
    now += 60_000;
    expect(limiter.hasRoom()).toBe(true);
  });

  it('refund devuelve el hueco en la misma ventana', () => {
    const limiter = new RateLimiter(1, 60_000, clock);
    const window = limiter.reserve();
    expect(limiter.hasRoom()).toBe(false);
    limiter.refund(window);
    expect(limiter.hasRoom()).toBe(true);
  });

  it('refund de una ventana anterior no toca la nueva', () => {
    const limiter = new RateLimiter(2, 60_000, clock);
    const old = limiter.reserve();
    now += 60_000;
    limiter.reserve();
    limiter.refund(old);
    limiter.reserve();
    expect(limiter.hasRoom()).toBe(false);
  });

  it('una instancia nueva (reiniciar el backend) empieza a cero', () => {
    const first = new RateLimiter(1, 60_000, clock);
    first.reserve();
    expect(first.hasRoom()).toBe(false);
    expect(new RateLimiter(1, 60_000, clock).hasRoom()).toBe(true);
  });
});

describe('GenerationLock', () => {
  it('rechaza un segundo uso mientras está ocupado', () => {
    const lock = new GenerationLock();
    expect(lock.tryAcquire()).toBe(true);
    expect(lock.isBusy).toBe(true);
    expect(lock.tryAcquire()).toBe(false);
  });

  it('se puede volver a usar tras liberarlo', () => {
    const lock = new GenerationLock();
    lock.tryAcquire();
    lock.release();
    expect(lock.isBusy).toBe(false);
    expect(lock.tryAcquire()).toBe(true);
  });
});
