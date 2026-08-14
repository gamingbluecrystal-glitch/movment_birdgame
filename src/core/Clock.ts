export class Clock {
  private lastTime: number = 0;
  private deltaTime: number = 0;
  private elapsedTime: number = 0;
  private isPaused: boolean = false;

  constructor() {
    this.lastTime = performance.now();
  }

  public tick(): number {
    const now = performance.now();
    const rawDelta = (now - this.lastTime) / 1000;
    this.lastTime = now;

    if (this.isPaused) {
      this.deltaTime = 0;
    } else {
      // Cap delta time to prevent physics explosions during frame drops/tab switches
      this.deltaTime = Math.min(rawDelta, 0.1);
      this.elapsedTime += this.deltaTime;
    }

    return this.deltaTime;
  }

  public getDelta(): number {
    return this.deltaTime;
  }

  public getElapsed(): number {
    return this.elapsedTime;
  }

  public pause(): void {
    this.isPaused = true;
  }

  public resume(): void {
    this.isPaused = false;
    this.lastTime = performance.now();
  }

  public togglePause(): boolean {
    if (this.isPaused) {
      this.resume();
    } else {
      this.pause();
    }
    return this.isPaused;
  }
}
