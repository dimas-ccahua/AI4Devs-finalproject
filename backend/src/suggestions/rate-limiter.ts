// Límite de peticiones de generación: ventana fija, global y en memoria.
// Reiniciar el backend lo pone a cero (no se guarda nada).
export class RateLimiter {
  private used = 0;
  private windowStart: number | null = null;

  constructor(
    private readonly max: number,
    private readonly windowMs: number,
    private readonly now: () => number = Date.now,
  ) {}

  // Abre una ventana nueva si no hay ninguna o la actual terminó.
  private roll(): number {
    const now = this.now();
    if (this.windowStart === null || now - this.windowStart >= this.windowMs) {
      this.windowStart = now;
      this.used = 0;
    }
    return this.windowStart;
  }

  hasRoom(): boolean {
    this.roll();
    return this.used < this.max;
  }

  // Reserva un hueco y devuelve la ventana a la que pertenece.
  reserve(): number {
    const window = this.roll();
    this.used++;
    return window;
  }

  // Devuelve el hueco solo si la ventana no ha cambiado entre medias.
  refund(window: number): void {
    if (this.windowStart === window && this.used > 0) {
      this.used--;
    }
  }

  retryAfterSeconds(): number {
    const window = this.roll();
    return Math.max(1, Math.ceil((window + this.windowMs - this.now()) / 1000));
  }
}
