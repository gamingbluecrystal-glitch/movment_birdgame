export type ActiveGesture = 'NONE' | 'GLIDE' | 'FLAP' | 'TAKEOFF' | 'TURN LEFT' | 'TURN RIGHT' | 'RESET' | 'GLIDE UP' | 'GLIDE DOWN';
export type FlapState = 'IDLE' | 'MOVING UP' | 'MOVING DOWN' | 'FLAP!';
export type JumpState = 'GROUNDED' | 'JUMPING!' | 'TAKEOFF!';
export type TurnState = 'CENTER' | 'LEFT' | 'RIGHT';
export type PitchState = 'LEVEL' | 'GLIDE UP' | 'GLIDE DOWN';
export type ResetState = 'READY' | 'RESET!';

export interface MotionInputState {
  activeGesture: ActiveGesture;
  glide: boolean;
  turn: number;            // Continuous -1.0 (left), 1.0 (right), 0.0 (center)
  pitch: number;           // Continuous 1.0 (glide up), -1.0 (glide down), 0.0 (level)
  flap: boolean;           // Single-frame discrete flap event (1 SPACE action)
  takeoff: boolean;        // Single-frame jump takeoff event
  reset: boolean;          // Single-frame hands overhead reset event
  turnState: TurnState;
  pitchState: PitchState;
  resetState: ResetState;
  wristDist: number;
  shoulderDist: number;
  normalizedSpread: number;
  smoothSpread: number;
  isCalibrated: boolean;
  leftWristY: number;
  rightWristY: number;
  averageWristY: number;
  shoulderY: number;
  wristShoulderDelta: number;
  wristTilt: number;
  flapState: FlapState;
  lastFlapTimestamp: number;
  flapCount: number;

  // Feet / Jump metrics
  feetY: number;
  jumpState: JumpState;
  jumpCount: number;
  lastJumpTimestamp: number;
}

export interface Landmark {
  x: number;
  y: number;
  z?: number;
  visibility?: number;
}

export interface GestureDetectorConfig {
  activationThreshold: number;    // Spread ratio to trigger GLIDE ON (default 3.00)
  deactivationThreshold: number;  // Spread ratio to trigger GLIDE OFF (default 2.5)
  smoothingFactor: number;        // Exponential smoothing factor for spread (default 0.3)
  minFlapDistance: number;        // Min vertical travel distance for flap (default 0.025)
  flapCooldownMs: number;         // Cooldown between flap events in ms (default 150)
  wristSmoothingFactor: number;   // Exponential smoothing factor for wrist Y (default 0.40)
  maxSyncDiff: number;            // Max vertical discrepancy between wrists for flapping (default 0.35)
  minJumpDistance: number;        // Min vertical UP jump distance (default 0.04)
  jumpCooldownMs: number;         // Cooldown between jumps in ms (default 800)
  minTiltThreshold: number;       // Min vertical wrist discrepancy to trigger turning (default 0.08)
  pitchThreshold: number;         // Min vertical wrist height relative to shoulder for pitch (default 0.06)
  overheadResetThreshold: number; // Min vertical wrist height above shoulder for overhead reset (default 0.24)
  resetSpreadThreshold: number;   // Max arm spread ratio allowed for reset (default 1.40 - narrow overhead)
  resetCooldownMs: number;        // Cooldown between overhead reset triggers (default 1200)
  glideSteerBufferMs: number;     // Continuous GLIDE ON duration required before turn/pitch steering activates (default 500)
}

export const DEFAULT_GESTURE_CONFIG: GestureDetectorConfig = {
  activationThreshold: 3.00,
  deactivationThreshold: 2.5,
  smoothingFactor: 0.3,
  minFlapDistance: 0.025,
  flapCooldownMs: 150,
  wristSmoothingFactor: 0.40,
  maxSyncDiff: 0.35,
  minJumpDistance: 0.04,
  jumpCooldownMs: 800,
  minTiltThreshold: 0.08,
  pitchThreshold: 0.06,
  overheadResetThreshold: 0.24,
  resetSpreadThreshold: 1.40,
  resetCooldownMs: 1200,
  glideSteerBufferMs: 200,
};

export class GestureDetector {
  public config: GestureDetectorConfig;
  private currentGlideState: boolean = false;
  private glideStartTime: number = 0;
  private prevSmoothedSpread: number = 0;
  private calibrationRestSpread: number = 1.0;
  public isCalibrated: boolean = false;

  // Exponential Moving Average Landmark States
  private smoothLeftWristX: number = 0;
  private smoothLeftWristY: number = 0;
  private smoothRightWristX: number = 0;
  private smoothRightWristY: number = 0;
  private smoothShoulderY: number = 0;
  private smoothNoseY: number = 0;

  // Flap Gesture Tracking State
  private baselineWristY: number = 0;
  private peakUpWristY: number = 0;
  private flapState: FlapState = 'IDLE';
  private stateStartTime: number = 0;
  private lastFlapTime: number = 0;
  private flapCount: number = 0;

  // Feet / Jump Tracking State
  private smoothFeetY: number = 0;
  private baselineFeetY: number = 0;
  private jumpState: JumpState = 'GROUNDED';
  private lastJumpTime: number = 0;
  private jumpCount: number = 0;
  private jumpArmed: boolean = true;

  // Turning, Pitch & Reset State
  private currentTurnState: TurnState = 'CENTER';
  private currentPitchState: PitchState = 'LEVEL';
  private currentResetState: ResetState = 'READY';
  private lastResetTime: number = 0;
  private resetArmed: boolean = true;

  public get turnState(): TurnState {
    return this.currentTurnState;
  }

  public get pitchState(): PitchState {
    return this.currentPitchState;
  }

  constructor(config: Partial<GestureDetectorConfig> = {}) {
    this.config = { ...DEFAULT_GESTURE_CONFIG, ...config };
  }

  public calibrateRest(restSpread: number): void {
    if (restSpread > 0.1) {
      this.calibrationRestSpread = restSpread;
      this.isCalibrated = true;
    }
  }

  public resetCalibration(): void {
    this.calibrationRestSpread = 1.0;
    this.isCalibrated = false;
  }

  public processPose(landmarks: Landmark[]): MotionInputState {
    const defaultState: MotionInputState = {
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
      smoothSpread: this.prevSmoothedSpread,
      isCalibrated: this.isCalibrated,
      leftWristY: 0,
      rightWristY: 0,
      averageWristY: 0,
      shoulderY: 0,
      wristShoulderDelta: 0,
      wristTilt: 0,
      flapState: this.flapState,
      lastFlapTimestamp: this.lastFlapTime,
      flapCount: this.flapCount,
      feetY: 0,
      jumpState: this.jumpState,
      jumpCount: this.jumpCount,
      lastJumpTimestamp: this.lastJumpTime,
    };

    if (!landmarks || landmarks.length <= 16) {
      this.currentGlideState = false;
      this.flapState = 'IDLE';
      this.jumpState = 'GROUNDED';
      this.currentTurnState = 'CENTER';
      this.currentPitchState = 'LEVEL';
      this.currentResetState = 'READY';
      return defaultState;
    }

    // MediaPipe Pose Indices:
    // 0: Nose (Head)
    // 11: Left Shoulder, 12: Right Shoulder
    // 15: Left Wrist,    16: Right Wrist
    // 23: Left Hip,      24: Right Hip
    // 27: Left Ankle,    28: Right Ankle
    const nose = landmarks[0];
    const leftShoulder = landmarks[11];
    const rightShoulder = landmarks[12];
    const leftWrist = landmarks[15];
    const rightWrist = landmarks[16];
    const leftHip = landmarks[23];
    const rightHip = landmarks[24];
    const leftAnkle = landmarks[27];
    const rightAnkle = landmarks[28];

    if (!leftShoulder || !rightShoulder || !leftWrist || !rightWrist) {
      this.currentGlideState = false;
      this.flapState = 'IDLE';
      this.jumpState = 'GROUNDED';
      this.currentTurnState = 'CENTER';
      this.currentPitchState = 'LEVEL';
      this.currentResetState = 'READY';
      return defaultState;
    }

    // Exponential Moving Average (EMA) position filtering (alpha = 0.40)
    const posAlpha = this.config.wristSmoothingFactor;

    this.smoothLeftWristX = this.smoothLeftWristX === 0 ? leftWrist.x : posAlpha * leftWrist.x + (1 - posAlpha) * this.smoothLeftWristX;
    this.smoothLeftWristY = this.smoothLeftWristY === 0 ? leftWrist.y : posAlpha * leftWrist.y + (1 - posAlpha) * this.smoothLeftWristY;
    this.smoothRightWristX = this.smoothRightWristX === 0 ? rightWrist.x : posAlpha * rightWrist.x + (1 - posAlpha) * this.smoothRightWristX;
    this.smoothRightWristY = this.smoothRightWristY === 0 ? rightWrist.y : posAlpha * rightWrist.y + (1 - posAlpha) * this.smoothRightWristY;

    const rawShoulderY = (leftShoulder.y + rightShoulder.y) / 2;
    this.smoothShoulderY = this.smoothShoulderY === 0 ? rawShoulderY : posAlpha * rawShoulderY + (1 - posAlpha) * this.smoothShoulderY;

    if (nose) {
      this.smoothNoseY = this.smoothNoseY === 0 ? nose.y : posAlpha * nose.y + (1 - posAlpha) * this.smoothNoseY;
    }

    // Calculate Euclidean distance between shoulders and wrists
    const shoulderDist = Math.hypot(
      leftShoulder.x - rightShoulder.x,
      leftShoulder.y - rightShoulder.y
    );

    const wristDist = Math.hypot(
      this.smoothLeftWristX - this.smoothRightWristX,
      this.smoothLeftWristY - this.smoothRightWristY
    );

    if (shoulderDist < 0.01) {
      return defaultState;
    }

    // Normalized arm spread relative to shoulder width
    const rawNormalizedSpread = wristDist / shoulderDist;

    // Exponential smoothing filter for arm spread
    const alpha = this.config.smoothingFactor;
    const smoothSpread = this.prevSmoothedSpread === 0
      ? rawNormalizedSpread
      : alpha * rawNormalizedSpread + (1 - alpha) * this.prevSmoothedSpread;

    this.prevSmoothedSpread = smoothSpread;

    // Relative spread accounts for optional rest-pose calibration
    const effectiveSpread = this.isCalibrated
      ? smoothSpread / this.calibrationRestSpread
      : smoothSpread;

    // Hysteresis threshold state machine for stable GLIDE ON/OFF switching
    if (this.currentGlideState) {
      if (effectiveSpread < this.config.deactivationThreshold) {
        this.currentGlideState = false;
        this.glideStartTime = 0;
      }
    } else {
      if (effectiveSpread > this.config.activationThreshold) {
        this.currentGlideState = true;
        this.glideStartTime = Date.now();
      }
    }

    const now = Date.now();
    const timeInGlide = this.currentGlideState ? (now - this.glideStartTime) : 0;
    const isGlideSteerReady = this.currentGlideState && (timeInGlide >= this.config.glideSteerBufferMs);

    const smoothAverageWristY = (this.smoothLeftWristY + this.smoothRightWristY) / 2;
    const wristShoulderDelta = this.smoothShoulderY - smoothAverageWristY; // Positive = wrists higher than shoulders
    const wristTilt = this.smoothLeftWristY - this.smoothRightWristY; // Positive = left wrist lower on screen

    // ----------------------------------------------------
    // Feet / Body Jump Distance Tracking
    // ----------------------------------------------------
    let rawBodyY = this.smoothShoulderY;
    if (leftAnkle && rightAnkle) {
      rawBodyY = (leftAnkle.y + rightAnkle.y) / 2;
    } else if (leftHip && rightHip) {
      rawBodyY = (leftHip.y + rightHip.y) / 2;
    }

    this.smoothFeetY = this.smoothFeetY === 0 ? rawBodyY : 0.5 * rawBodyY + 0.5 * this.smoothFeetY;
    if (this.baselineFeetY === 0) {
      this.baselineFeetY = this.smoothFeetY;
    } else {
      this.baselineFeetY = 0.03 * this.smoothFeetY + 0.97 * this.baselineFeetY;
    }
    const jumpDelta = this.baselineFeetY - this.smoothFeetY; // Positive = moving UP on screen

    // ----------------------------------------------------
    // PRIORITY SYSTEM EVALUATION (Priority 1 to 6)
    // ----------------------------------------------------
    let activeGesture: ActiveGesture = 'NONE';
    let resetTriggered = false;
    let jumpTriggered = false;
    let flapTriggered = false;
    let turnVal = 0.0;
    let pitchVal = 0.0;

    // PRIORITY 1: RESET (🙌 Both hands straight UP overhead above head)
    // Very Narrow Criteria: Both wrists must be high above head/shoulder level AND hands must be close together (narrow spread <= resetSpreadThreshold)
    const headLevelY = this.smoothNoseY > 0 ? (this.smoothNoseY - 0.05) : (this.smoothShoulderY - 0.18);
    const isBothWristsVeryHigh = (this.smoothLeftWristY > 0 && this.smoothRightWristY > 0) &&
                                  (this.smoothLeftWristY < headLevelY && this.smoothRightWristY < headLevelY);
    const isSufficientHeight = isBothWristsVeryHigh || (wristShoulderDelta >= this.config.overheadResetThreshold);
    const isNarrowSpread = rawNormalizedSpread <= this.config.resetSpreadThreshold;

    const isHandsOverhead = isSufficientHeight && isNarrowSpread;

    if (isHandsOverhead) {
      this.currentResetState = 'RESET!';
      if (this.resetArmed && now - this.lastResetTime >= this.config.resetCooldownMs) {
        resetTriggered = true;
        this.lastResetTime = now;
        this.resetArmed = false; // Require dropping hands to re-arm!
      }
      activeGesture = 'RESET';
    } else {
      this.currentResetState = 'READY';
      if (this.smoothLeftWristY > headLevelY + 0.05 || this.smoothRightWristY > headLevelY + 0.05) {
        this.resetArmed = true; // Re-arm edge trigger when hands are lowered below head
      }
    }

    // PRIORITY 2: TAKEOFF / JUMP (🧍 Physical Jump)
    if (activeGesture === 'NONE') {
      const timeSinceLastJump = now - this.lastJumpTime;
      if (jumpDelta >= this.config.minJumpDistance) {
        if (this.jumpArmed && timeSinceLastJump >= this.config.jumpCooldownMs) {
          jumpTriggered = true;
          this.jumpCount++;
          this.lastJumpTime = now;
          this.jumpArmed = false; // Disarm edge trigger until landing
          this.jumpState = 'TAKEOFF!';
          activeGesture = 'TAKEOFF';
        } else if (timeSinceLastJump < 500) {
          this.jumpState = 'TAKEOFF!';
          activeGesture = 'TAKEOFF';
        } else {
          this.jumpState = 'JUMPING!';
        }
      } else {
        if (jumpDelta <= 0.015) {
          this.jumpArmed = true; // Re-arm jump edge trigger when landed
          this.jumpState = 'GROUNDED';
        } else {
          this.jumpState = 'JUMPING!';
        }
      }
    }

    // PRIORITY 3: TURN LEFT / TURN RIGHT (🖐️ Asymmetric Wrists)
    // Requires continuous GLIDE ON for at least glideSteerBufferMs (default 500ms) to prevent accidental turns during flapping
    if (activeGesture === 'NONE' && isGlideSteerReady) {
      const tiltAbs = Math.abs(wristTilt);
      if (tiltAbs >= this.config.minTiltThreshold) {
        const tiltIntensity = Math.min(1.0, (tiltAbs - this.config.minTiltThreshold) / 0.15);
        if (wristTilt > 0) {
          // Left wrist lower on screen (larger Y), Right wrist higher -> TURN LEFT
          this.currentTurnState = 'LEFT';
          turnVal = -tiltIntensity;
          activeGesture = 'TURN LEFT';
        } else {
          // Right wrist lower on screen (larger Y), Left wrist higher -> TURN RIGHT
          this.currentTurnState = 'RIGHT';
          turnVal = tiltIntensity;
          activeGesture = 'TURN RIGHT';
        }
      } else {
        this.currentTurnState = 'CENTER';
      }
    } else {
      this.currentTurnState = 'CENTER';
    }

    // PRIORITY 4: FLAP / FLY (👐 Both hands UP -> DOWN Cycle)
    // Synchronized wrists check
    const wristYDiff = Math.abs(this.smoothLeftWristY - this.smoothRightWristY);
    const isSynchronized = wristYDiff <= this.config.maxSyncDiff;
    const isArmExtended = this.currentGlideState || effectiveSpread >= 1.2;

    if (!isArmExtended || !isSynchronized) {
      this.flapState = 'IDLE';
      this.baselineWristY = smoothAverageWristY;
      this.peakUpWristY = smoothAverageWristY;
    } else {
      const timeSinceLastFlap = now - this.lastFlapTime;

      switch (this.flapState) {
        case 'IDLE':
          this.baselineWristY = 0.15 * smoothAverageWristY + 0.85 * this.baselineWristY;
          if (this.baselineWristY - smoothAverageWristY >= this.config.minFlapDistance) {
            if (timeSinceLastFlap >= this.config.flapCooldownMs) {
              this.flapState = 'MOVING UP';
              this.peakUpWristY = smoothAverageWristY;
              this.stateStartTime = now;
            }
          }
          break;

        case 'MOVING UP':
          if (smoothAverageWristY < this.peakUpWristY) {
            this.peakUpWristY = smoothAverageWristY;
          }
          if (smoothAverageWristY - this.peakUpWristY >= this.config.minFlapDistance * 0.3) {
            this.flapState = 'MOVING DOWN';
            this.stateStartTime = now;
          }
          if (now - this.stateStartTime > 1000) {
            this.flapState = 'IDLE';
            this.baselineWristY = smoothAverageWristY;
          }
          break;

        case 'MOVING DOWN':
          if (smoothAverageWristY - this.peakUpWristY >= this.config.minFlapDistance) {
            if (timeSinceLastFlap >= this.config.flapCooldownMs) {
              flapTriggered = true;
              this.flapCount += 1; // 1 Flap Motion Cycle = 1 SPACE Action!
              this.lastFlapTime = now;
              this.flapState = 'FLAP!';
              this.stateStartTime = now;
            }
          }
          if (now - this.stateStartTime > 1000) {
            this.flapState = 'IDLE';
            this.baselineWristY = smoothAverageWristY;
          }
          break;

        case 'FLAP!':
          if (now - this.stateStartTime >= 200) {
            this.flapState = 'IDLE';
            this.baselineWristY = smoothAverageWristY;
          }
          break;
      }
    }

    if (activeGesture === 'NONE' && (this.flapState === 'FLAP!' || flapTriggered)) {
      activeGesture = 'FLAP';
    }

    // PRIORITY 5: GLIDE UP / GLIDE DOWN (👐 Both hands raised/lowered together)
    // Requires continuous GLIDE ON for at least glideSteerBufferMs (default 500ms) to prevent post-flap diving/pitching
    if (activeGesture === 'NONE' && isGlideSteerReady) {
      const pitchDeltaAbs = Math.abs(wristShoulderDelta);
      if (pitchDeltaAbs >= this.config.pitchThreshold) {
        const pitchIntensity = Math.min(1.0, (pitchDeltaAbs - this.config.pitchThreshold) / 0.15);
        if (wristShoulderDelta > 0) {
          // Wrists higher than shoulders -> GLIDE UP
          this.currentPitchState = 'GLIDE UP';
          pitchVal = pitchIntensity;
          activeGesture = 'GLIDE UP';
        } else {
          // Wrists lower than shoulders -> GLIDE DOWN
          this.currentPitchState = 'GLIDE DOWN';
          pitchVal = -pitchIntensity;
          activeGesture = 'GLIDE DOWN';
        }
      } else {
        this.currentPitchState = 'LEVEL';
      }
    } else {
      this.currentPitchState = 'LEVEL';
    }

    // PRIORITY 6: GLIDE (👐 Both hands straight outward)
    if (activeGesture === 'NONE' && this.currentGlideState) {
      activeGesture = 'GLIDE';
    }

    return {
      activeGesture,
      glide: this.currentGlideState,
      turn: turnVal,
      pitch: pitchVal,
      flap: flapTriggered,
      takeoff: jumpTriggered,
      reset: resetTriggered,
      turnState: this.currentTurnState,
      pitchState: this.currentPitchState,
      resetState: this.currentResetState,
      wristDist,
      shoulderDist,
      normalizedSpread: rawNormalizedSpread,
      smoothSpread: effectiveSpread,
      isCalibrated: this.isCalibrated,
      leftWristY: this.smoothLeftWristY,
      rightWristY: this.smoothRightWristY,
      averageWristY: smoothAverageWristY,
      shoulderY: this.smoothShoulderY,
      wristShoulderDelta,
      wristTilt,
      flapState: this.flapState,
      lastFlapTimestamp: this.lastFlapTime,
      flapCount: this.flapCount,
      feetY: this.smoothFeetY,
      jumpState: this.jumpState,
      jumpCount: this.jumpCount,
      lastJumpTimestamp: this.lastJumpTime,
    };
  }

  public reset(): void {
    this.currentGlideState = false;
    this.glideStartTime = 0;
    this.prevSmoothedSpread = 0;
    this.smoothLeftWristX = 0;
    this.smoothLeftWristY = 0;
    this.smoothRightWristX = 0;
    this.smoothRightWristY = 0;
    this.smoothShoulderY = 0;
    this.smoothNoseY = 0;
    this.baselineWristY = 0;
    this.peakUpWristY = 0;
    this.flapState = 'IDLE';
    this.flapCount = 0;
    this.lastFlapTime = 0;
    this.smoothFeetY = 0;
    this.baselineFeetY = 0;
    this.jumpState = 'GROUNDED';
    this.jumpCount = 0;
    this.lastJumpTime = 0;
    this.jumpArmed = true;
    this.currentTurnState = 'CENTER';
    this.currentPitchState = 'LEVEL';
    this.currentResetState = 'READY';
    this.lastResetTime = 0;
    this.resetArmed = true;
  }
}
