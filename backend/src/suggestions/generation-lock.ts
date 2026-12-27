// Una sola generación a la vez en todo el backend.
export class GenerationLock {
  private busy = false;

  get isBusy(): boolean {
    return this.busy;
  }

  tryAcquire(): boolean {
    if (this.busy) {
      return false;
    }
    this.busy = true;
    return true;
  }

  release(): void {
    this.busy = false;
  }
}
