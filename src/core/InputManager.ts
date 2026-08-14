import { EventBus } from './EventBus';

export interface KeyMap {
  forward: string[];
  backward: string[];
  left: string[];
  right: string[];
  flap: string[];
  takeoff: string[];
  glide: string[];
  toggleCamera: string[];
  reset: string[];
  pause: string[];
}

export const DEFAULT_KEY_MAP: KeyMap = {
  forward: ['KeyW', 'ArrowUp'],
  backward: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  flap: ['Space'],
  takeoff: ['KeyT'],
  glide: ['ShiftLeft', 'ShiftRight'],
  toggleCamera: ['KeyC'],
  reset: ['KeyR'],
  pause: ['Escape']
};

export class InputManager {
  private static instance: InputManager;
  private keyMap: KeyMap = DEFAULT_KEY_MAP;
  private keysDown: Set<string> = new Set();
  private keysPressed: Set<string> = new Set();
  private keysReleased: Set<string> = new Set();

  public mouseDeltaX: number = 0;
  public mouseDeltaY: number = 0;
  public isPointerLocked: boolean = false;

  // Motion Control Overrides & Analog Values
  public motionGlideOverride: boolean = false;
  public motionLeftOverride: boolean = false;
  public motionRightOverride: boolean = false;
  public motionForwardOverride: boolean = false;
  public motionBackwardOverride: boolean = false;
  public motionTurnAnalog: number = 0;  // -1.0 (left) to 1.0 (right)
  public motionPitchAnalog: number = 0; // 1.0 (glide up) to -1.0 (glide down)

  private eventBus = EventBus.getInstance();

  private constructor() {
    window.addEventListener('keydown', this.onKeyDown.bind(this));
    window.addEventListener('keyup', this.onKeyUp.bind(this));
    window.addEventListener('mousemove', this.onMouseMove.bind(this));
    window.addEventListener('mousedown', this.onMouseDown.bind(this));
    document.addEventListener('pointerlockchange', this.onPointerLockChange.bind(this));
  }

  public static getInstance(): InputManager {
    if (!InputManager.instance) {
      InputManager.instance = new InputManager();
    }
    return InputManager.instance;
  }

  public requestPointerLock(element: HTMLElement): void {
    element.requestPointerLock();
  }

  public exitPointerLock(): void {
    if (document.pointerLockElement) {
      document.exitPointerLock();
    }
  }

  private onPointerLockChange(): void {
    this.isPointerLocked = !!document.pointerLockElement;
  }

  private onMouseDown(e: MouseEvent): void {
    if (e.button === 0) { // Left Click triggers flap
      this.keysPressed.add('Space');
      this.keysDown.add('Space');
      setTimeout(() => this.keysDown.delete('Space'), 200);
    }
  }

  private onKeyDown(e: KeyboardEvent): void {
    // Prevent browser default scrolling for Space & Arrow keys
    if (e.code === 'Space' || e.key === ' ' || e.code.startsWith('Arrow')) {
      e.preventDefault();
    }

    const code = (e.code === 'Space' || e.key === ' ') ? 'Space' : e.code;

    if (!this.keysDown.has(code)) {
      this.keysPressed.add(code);
    }
    this.keysDown.add(code);

    if (e.key === 't' || e.key === 'T') {
      this.keysPressed.add('KeyT');
      this.keysDown.add('KeyT');
    }

    // Fire one-shot trigger events
    if (this.isKey(code, this.keyMap.takeoff) || e.key === 't' || e.key === 'T') {
      this.eventBus.emit('input:takeoff');
    }
    if (this.isKey(code, this.keyMap.toggleCamera)) {
      this.eventBus.emit('input:toggleCamera');
    }
    if (this.isKey(code, this.keyMap.reset)) {
      this.eventBus.emit('input:reset');
    }
    if (this.isKey(code, this.keyMap.pause)) {
      this.eventBus.emit('input:pause');
    }
  }

  private onKeyUp(e: KeyboardEvent): void {
    const code = (e.code === 'Space' || e.key === ' ') ? 'Space' : e.code;
    this.keysDown.delete(code);
    this.keysReleased.add(code);
    if (e.key === 't' || e.key === 'T') {
      this.keysDown.delete('KeyT');
      this.keysReleased.add('KeyT');
    }
  }

  private onMouseMove(e: MouseEvent): void {
    if (this.isPointerLocked) {
      this.mouseDeltaX += e.movementX;
      this.mouseDeltaY += e.movementY;
    }
  }

  private isKey(code: string, bindings: string[]): boolean {
    return bindings.includes(code);
  }

  public isActionActive(action: keyof KeyMap): boolean {
    if (action === 'glide' && this.motionGlideOverride) {
      return true;
    }
    if (action === 'left' && (this.motionLeftOverride || this.motionTurnAnalog < -0.05)) {
      return true;
    }
    if (action === 'right' && (this.motionRightOverride || this.motionTurnAnalog > 0.05)) {
      return true;
    }
    if (action === 'forward' && (this.motionForwardOverride || this.motionPitchAnalog > 0.05)) {
      return true;
    }
    if (action === 'backward' && (this.motionBackwardOverride || this.motionPitchAnalog < -0.05)) {
      return true;
    }
    const bindings = this.keyMap[action];
    for (const code of bindings) {
      if (this.keysDown.has(code)) return true;
    }
    return false;
  }

  public isActionPressed(action: keyof KeyMap): boolean {
    const bindings = this.keyMap[action];
    for (const code of bindings) {
      if (this.keysPressed.has(code)) return true;
    }
    return false;
  }

  private flapImpulseQueue: number = 0;

  public triggerAction(action: keyof KeyMap, count: number = 1): void {
    const bindings = this.keyMap[action];
    if (bindings && bindings.length > 0) {
      const code = bindings[0];
      this.keysPressed.add(code);
      this.keysDown.add(code);
      if (action === 'flap') {
        this.flapImpulseQueue += count;
      }
      setTimeout(() => this.keysDown.delete(code), 100);

      if (action === 'takeoff') this.eventBus.emit('input:takeoff');
      if (action === 'toggleCamera') this.eventBus.emit('input:toggleCamera');
      if (action === 'reset') this.eventBus.emit('input:reset');
      if (action === 'pause') this.eventBus.emit('input:pause');
    }
  }

  public consumeFlapImpulses(): number {
    if (this.flapImpulseQueue > 0) {
      const count = this.flapImpulseQueue;
      this.flapImpulseQueue = 0;
      return count;
    }
    if (this.isActionPressed('flap')) {
      return 1;
    }
    return 0;
  }

  public update(): void {
    // Clear single-frame press/release sets and mouse deltas
    this.keysPressed.clear();
    this.keysReleased.clear();
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
  }

  public setKeyMap(newMap: Partial<KeyMap>): void {
    this.keyMap = { ...this.keyMap, ...newMap };
  }
}
