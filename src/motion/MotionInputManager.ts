import { PoseTracker } from './PoseTracker';
import { GestureDetector } from './GestureDetector';
import type { MotionInputState, GestureDetectorConfig } from './GestureDetector';
import { InputManager } from '../core/InputManager';

export interface MotionInputManagerListeners {
  onStateUpdate?: (state: MotionInputState) => void;
  onStatusChange?: (status: string) => void;
  onError?: (error: Error) => void;
}

export class MotionInputManager {
  private static instance: MotionInputManager;

  public poseTracker: PoseTracker;
  public gestureDetector: GestureDetector;
  private inputManager: InputManager;

  private isEnabled: boolean = false;
  private currentMotionState: MotionInputState;
  private listeners: MotionInputManagerListeners = {};

  private constructor() {
    this.inputManager = InputManager.getInstance();
    this.gestureDetector = new GestureDetector();

    this.currentMotionState = {
      activeGesture: 'NONE',
      glide: false,
      turn: 0,
      pitch: 0,
      flap: false,
      takeoff: false,
      reset: false,
      turnState: 'CENTER',
      pitchState: 'LEVEL',
      resetState: 'READY',
      wristDist: 0,
      shoulderDist: 0,
      normalizedSpread: 0,
      smoothSpread: 0,
      isCalibrated: false,
      leftWristY: 0,
      rightWristY: 0,
      averageWristY: 0,
      shoulderY: 0,
      wristShoulderDelta: 0,
      wristTilt: 0,
      flapState: 'IDLE',
      lastFlapTimestamp: 0,
      flapCount: 0,
      feetY: 0,
      jumpState: 'GROUNDED',
      jumpCount: 0,
      lastJumpTimestamp: 0,
    };

    this.poseTracker = new PoseTracker({
      onPoseDetected: (landmarks) => this.handlePose(landmarks),
      onStatusChange: (status) => this.notifyStatus(status),
      onError: (err) => this.notifyError(err),
    });
  }

  public static getInstance(): MotionInputManager {
    if (!MotionInputManager.instance) {
      MotionInputManager.instance = new MotionInputManager();
    }
    return MotionInputManager.instance;
  }

  public setListeners(listeners: MotionInputManagerListeners): void {
    this.listeners = listeners;
  }

  public setElements(video: HTMLVideoElement, canvas: HTMLCanvasElement): void {
    this.poseTracker.setElements(video, canvas);
  }

  public async enable(): Promise<void> {
    if (this.isEnabled) return;

    try {
      await this.poseTracker.startCamera();
      this.isEnabled = true;
    } catch (err) {
      this.isEnabled = false;
      this.clearOverrides();
      throw err;
    }
  }

  public disable(): void {
    this.isEnabled = false;
    this.poseTracker.stopCamera();
    this.gestureDetector.reset();
    this.clearOverrides();

    this.currentMotionState = {
      ...this.currentMotionState,
      activeGesture: 'NONE',
      glide: false,
      turn: 0,
      pitch: 0,
      flap: false,
      takeoff: false,
      reset: false,
      turnState: 'CENTER',
      pitchState: 'LEVEL',
      resetState: 'READY',
      flapState: 'IDLE',
      jumpState: 'GROUNDED',
      normalizedSpread: 0,
      smoothSpread: 0,
    };

    if (this.listeners.onStateUpdate) {
      this.listeners.onStateUpdate(this.currentMotionState);
    }
  }

  private clearOverrides(): void {
    this.inputManager.motionGlideOverride = false;
    this.inputManager.motionLeftOverride = false;
    this.inputManager.motionRightOverride = false;
    this.inputManager.motionForwardOverride = false;
    this.inputManager.motionBackwardOverride = false;
    this.inputManager.motionTurnAnalog = 0;
    this.inputManager.motionPitchAnalog = 0;
  }

  public toggle(): Promise<void> {
    if (this.isEnabled) {
      this.disable();
      return Promise.resolve();
    } else {
      return this.enable();
    }
  }

  public calibrateRestPose(): void {
    if (this.currentMotionState.normalizedSpread > 0) {
      this.gestureDetector.calibrateRest(this.currentMotionState.normalizedSpread);
    }
  }

  public resetCalibration(): void {
    this.gestureDetector.resetCalibration();
  }

  public updateConfig(config: Partial<GestureDetectorConfig>): void {
    this.gestureDetector.config = { ...this.gestureDetector.config, ...config };
  }

  private handlePose(landmarks: any[]): void {
    if (!this.isEnabled) return;

    const state = this.gestureDetector.processPose(landmarks);
    this.currentMotionState = state;

    // Direct InputManager state & analog value synchronization
    this.inputManager.motionGlideOverride = state.glide;
    this.inputManager.motionLeftOverride = (state.turnState === 'LEFT');
    this.inputManager.motionRightOverride = (state.turnState === 'RIGHT');
    this.inputManager.motionForwardOverride = (state.pitchState === 'GLIDE UP');
    this.inputManager.motionBackwardOverride = (state.pitchState === 'GLIDE DOWN');
    this.inputManager.motionTurnAnalog = state.turn;
    this.inputManager.motionPitchAnalog = state.pitch;

    // Trigger exactly ONE SPACE action event per completed motion flap gesture cycle
    if (state.flap) {
      this.inputManager.triggerAction('flap', 1);
    }

    // Trigger TAKEOFF action when physical jump gesture is detected
    if (state.takeoff) {
      this.inputManager.triggerAction('takeoff');
    }

    // Trigger RESET action when hands overhead reset gesture is detected
    if (state.reset) {
      this.inputManager.triggerAction('reset');
    }

    if (this.listeners.onStateUpdate) {
      this.listeners.onStateUpdate(state);
    }
  }

  private notifyStatus(status: string): void {
    if (this.listeners.onStatusChange) {
      this.listeners.onStatusChange(status);
    }
  }

  private notifyError(err: Error): void {
    if (this.listeners.onError) {
      this.listeners.onError(err);
    }
  }

  public get active(): boolean {
    return this.isEnabled;
  }

  public get getState(): MotionInputState {
    return this.currentMotionState;
  }
}
