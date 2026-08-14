import * as THREE from 'three';
import { EventBus } from '../core/EventBus';
import type { Landmark } from '../discovery/DiscoveryManager';
import { FlightController } from '../flight/FlightController';

export class HUD {
  private container: HTMLElement;
  private speedEl!: HTMLElement;
  private altEl!: HTMLElement;
  private compassEl!: HTMLElement;
  private toastEl!: HTMLElement;
  private pauseOverlayEl!: HTMLElement;
  private crashOverlayEl!: HTMLElement;
  private eventBus = EventBus.getInstance();

  constructor() {
    this.container = document.createElement('div');
    this.container.id = 'hud-container';
    this.container.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      user-select: none;
      font-family: 'Outfit', 'Inter', sans-serif;
    `;
    document.body.appendChild(this.container);

    this.render();
    this.setupListeners();
  }

  private render(): void {
    this.container.innerHTML = `
      <!-- Top Left: Flight Instruments -->
      <div id="hud-instruments" class="hud-panel" style="position: absolute; top: 20px; left: 20px; display: flex; gap: 24px; padding: 14px 20px; z-index: 10;">
        <div style="display: flex; flex-direction: column;">
          <span style="font-size: 10px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px;">Speed</span>
          <span id="hud-speed" style="font-size: 24px; font-weight: 700; color: #38bdf8;">0 <span style="font-size: 14px; font-weight: 400;">m/s</span></span>
        </div>
        <div style="width: 1px; background: rgba(255,255,255,0.1); margin: 2px 0;"></div>
        <div style="display: flex; flex-direction: column;">
          <span style="font-size: 10px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 1px;">Altitude</span>
          <span id="hud-alt" style="font-size: 24px; font-weight: 700; color: #4ade80;">0 <span style="font-size: 14px; font-weight: 400;">m</span></span>
        </div>
      </div>

      <!-- Top Center: Compass Bar -->
      <div id="hud-compass-container" class="hud-panel" style="position: absolute; top: 20px; left: 50%; transform: translateX(-50%); padding: 8px 24px; font-weight: 700; font-size: 16px; color: #f8fafc; letter-spacing: 2px; z-index: 10;">
        <span id="hud-compass">N</span>
      </div>

      <!-- Center Toast Banner -->
      <div id="hud-toast" style="position: absolute; top: 100px; left: 50%; transform: translateX(-50%); background: rgba(15, 23, 42, 0.85); border: 1px solid rgba(255, 255, 255, 0.15); padding: 12px 28px; border-radius: 20px; color: #f8fafc; font-weight: 600; font-size: 15px; opacity: 0; transition: opacity 0.4s ease, transform 0.4s ease; backdrop-filter: blur(8px); z-index: 10;">
        Welcome to Skyward Wings!
      </div>

      <!-- Bottom Right: Flight Controls Guide -->
      <div id="hud-controls" class="hud-panel" style="position: absolute; bottom: 20px; right: 20px; padding: 14px 18px; font-size: 12px; z-index: 10; width: 230px;">
        <div style="font-weight: 700; color: #94a3b8; text-transform: uppercase; margin-bottom: 8px; font-size: 11px; letter-spacing: 1px;">Keyboard Flight Controls</div>
        <div style="display: grid; grid-template-columns: auto 1fr; gap: 6px 12px; color: #e2e8f0;">
          <span style="font-weight: 700; color: #f59e0b;">T</span><span>Takeoff (5m elevation)</span>
          <span style="font-weight: 700; color: #38bdf8;">SPACE</span><span>Flap Wings</span>
          <span style="font-weight: 700; color: #4ade80;">SHIFT</span><span>Hold to Glide</span>
          <span style="font-weight: 700; color: #38bdf8;">W</span><span>Head Up & Fly Up</span>
          <span style="font-weight: 700; color: #38bdf8;">S</span><span>Tail Up & Dive / Fall</span>
          <span style="font-weight: 700; color: #38bdf8;">A / D</span><span>Turn Right / Left (Inverted)</span>
          <span style="font-weight: 700; color: #e2e8f0;">C</span><span>Toggle Camera</span>
          <span style="font-weight: 700; color: #ef4444;">R</span><span>Restart Flight</span>
        </div>
        <div style="margin-top: 8px; font-size: 10px; color: #94a3b8; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 6px;">
          * Slow down below 10 m/s near ground to land safely.
        </div>
      </div>

      <!-- Pause Menu Overlay -->
      <div id="hud-pause" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: rgba(11, 15, 25, 0.75); backdrop-filter: blur(8px); display: none; flex-direction: column; justify-content: center; align-items: center; z-index: 100; pointer-events: auto;">
        <div class="hud-panel" style="padding: 40px; text-align: center; width: 340px; display: flex; flex-direction: column; gap: 20px;">
          <h2 style="font-size: 28px; font-weight: 700; color: #f8fafc;">PAUSED</h2>
          <button id="btn-resume" style="padding: 12px; border-radius: 8px; border: none; background: #38bdf8; color: #0f172a; font-weight: 700; font-size: 15px; cursor: pointer; transition: transform 0.1s;">Resume Flying</button>
          <button id="btn-reset" style="padding: 12px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.2); background: rgba(255,255,255,0.05); color: #f8fafc; font-weight: 600; font-size: 14px; cursor: pointer;">Restart Flight (R)</button>
        </div>
      </div>

      <!-- Game Over Crash Overlay -->
      <div id="hud-crash" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: rgba(30, 10, 10, 0.85); backdrop-filter: blur(10px); display: none; flex-direction: column; justify-content: center; align-items: center; z-index: 100; pointer-events: auto;">
        <div class="hud-panel" style="padding: 40px; text-align: center; width: 360px; display: flex; flex-direction: column; gap: 16px; border: 1px solid rgba(239, 68, 68, 0.4); box-shadow: 0 0 40px rgba(239,68,68,0.2);">
          <div style="font-size: 14px; text-transform: uppercase; letter-spacing: 3px; font-weight: 700; color: #ef4444;">Flight Terminated</div>
          <h2 style="font-size: 32px; font-weight: 700; color: #ffffff; margin: 0;">CRASHED!</h2>
          <p id="hud-crash-reason" style="font-size: 14px; color: #94a3b8; margin: 0;">You collided with the terrain.</p>
          <div style="height: 1px; background: rgba(255,255,255,0.1); margin: 8px 0;"></div>
          <button id="btn-restart" style="padding: 14px; border-radius: 8px; border: none; background: #ef4444; color: #ffffff; font-weight: 700; font-size: 16px; cursor: pointer; transition: transform 0.1s; box-shadow: 0 4px 14px rgba(239,68,68,0.4);">Try Again (Press R)</button>
        </div>
      </div>
    `;

    this.speedEl = document.getElementById('hud-speed')!;
    this.altEl = document.getElementById('hud-alt')!;
    this.compassEl = document.getElementById('hud-compass')!;
    this.toastEl = document.getElementById('hud-toast')!;
    this.pauseOverlayEl = document.getElementById('hud-pause')!;
    this.crashOverlayEl = document.getElementById('hud-crash')!;
  }

  private setupListeners(): void {
    this.eventBus.on('landmark:discovered', (landmark: Landmark) => {
      this.showToast(`📍 Discovered Landmark: ${landmark.name}`);
    });

    this.eventBus.on('input:pause', () => {
      this.togglePauseMenu();
    });

    this.eventBus.on('player:crashed', (reason: string) => {
      this.showCrashScreen(reason);
    });

    document.getElementById('btn-resume')?.addEventListener('click', () => {
      this.hidePauseMenu();
    });

    document.getElementById('btn-reset')?.addEventListener('click', () => {
      this.eventBus.emit('input:reset');
      this.hidePauseMenu();
    });

    document.getElementById('btn-restart')?.addEventListener('click', () => {
      this.eventBus.emit('input:reset');
      this.hideCrashScreen();
    });
  }

  public update(flight: FlightController, heightmap?: any): void {
    const terrainY = heightmap ? heightmap.getHeight(flight.position.x, flight.position.z) : 0;
    const relAlt = flight.isGrounded ? 0 : Math.max(0, Math.round(flight.position.y - (terrainY + 0.6)));
    const currentSpeed = flight.isGrounded ? flight.speed : flight.velocity.length();
    this.speedEl.innerHTML = `${Math.round(currentSpeed)} <span style="font-size: 14px; font-weight: 400;">m/s</span>`;
    this.altEl.innerHTML = `${relAlt} <span style="font-size: 14px; font-weight: 400;">m</span>`;

    // Compass calculation
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(flight.orientation);
    const angle = Math.atan2(forward.x, forward.z) * (180 / Math.PI);
    const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
    const idx = Math.round(((angle + 180) % 360) / 45) % 8;
    this.compassEl.innerText = directions[idx];

    // Hide crash screen when flight is reset
    if (!flight.isCrashed && this.crashOverlayEl.style.display === 'flex') {
      this.hideCrashScreen();
    }
  }

  public showToast(message: string, durationMs: number = 3500): void {
    this.toastEl.innerText = message;
    this.toastEl.style.opacity = '1';
    this.toastEl.style.transform = 'translateX(-50%) translateY(0)';

    setTimeout(() => {
      this.toastEl.style.opacity = '0';
      this.toastEl.style.transform = 'translateX(-50%) translateY(-10px)';
    }, durationMs);
  }

  public togglePauseMenu(): void {
    const isVisible = this.pauseOverlayEl.style.display === 'flex';
    this.pauseOverlayEl.style.display = isVisible ? 'none' : 'flex';
  }

  public hidePauseMenu(): void {
    this.pauseOverlayEl.style.display = 'none';
  }

  public showCrashScreen(reason: string): void {
    const reasonEl = document.getElementById('hud-crash-reason');
    if (reasonEl) reasonEl.innerText = reason;
    this.crashOverlayEl.style.display = 'flex';
  }

  public hideCrashScreen(): void {
    this.crashOverlayEl.style.display = 'none';
  }
}
