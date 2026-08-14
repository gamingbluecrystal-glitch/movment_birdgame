import * as THREE from 'three';
import { type FlightConfig, DEFAULT_FLIGHT_CONFIG } from './FlightConfig';
import { InputManager } from '../core/InputManager';
import { BirdModel } from '../birds/BirdModel';
import { EventBus } from '../core/EventBus';
import { Heightmap } from '../terrain/Heightmap';

export class FlightController {
  public config: FlightConfig;
  public position: THREE.Vector3 = new THREE.Vector3(0, 0, 0);
  public velocity: THREE.Vector3 = new THREE.Vector3(0, 0, 0);
  public orientation: THREE.Quaternion = new THREE.Quaternion();

  public speed: number = 0;
  public verticalVelocity: number = 0;
  public isGliding: boolean = false;
  public isFlapping: boolean = false;
  public isCrashed: boolean = false;
  public isGrounded: boolean = true; // Start grounded on legs

  private walkSpeed: number = 0;
  private currentPitch: number = 0;
  private currentRoll: number = 0;
  private currentYaw: number = 0;

  private flapAnimationPhase: number = 0;
  private flapTimer: number = 0;
  private takeoffCooldown: number = 0;
  private birdModel: BirdModel;
  private inputManager: InputManager;
  private eventBus = EventBus.getInstance();

  // Thermal and external wind influences (updated by thermal/wind systems)
  public externalUpwardForce: number = 0;
  public externalWindVector: THREE.Vector3 = new THREE.Vector3();

  private lastHeightmap?: Heightmap;

  constructor(birdModel: BirdModel, config: FlightConfig = DEFAULT_FLIGHT_CONFIG) {
    this.birdModel = birdModel;
    this.config = { ...config };
    this.inputManager = InputManager.getInstance();

    // Initial orientation looking down -Z axis
    this.orientation.setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0);

    // Listen for manual reset event
    this.eventBus.on('input:reset', () => {
      this.resetPositionOnGround(this.lastHeightmap);
    });

    // Listen for takeoff event (triggered by T key)
    this.eventBus.on('input:takeoff', () => {
      if (this.isGrounded) {
        this.takeoff(this.lastHeightmap);
      }
    });
  }

  public update(delta: number, heightmap?: Heightmap): void {
    if (delta <= 0) return;
    if (heightmap) {
      this.lastHeightmap = heightmap;
    }

    if (this.isCrashed) {
      return;
    }

    if (this.takeoffCooldown > 0) {
      this.takeoffCooldown -= delta;
    }

    this.handleInput(delta, heightmap);
    this.updateFlightPhysics(delta);

    // Check collision / landing logic with terrain
    if (heightmap && !this.isGrounded) {
      this.checkCollision(heightmap);
    }

    this.updateAnimation(delta);
    this.updateModelTransform();
  }

  private handleInput(delta: number, heightmap?: Heightmap): void {
    const input = this.inputManager;

    const takeoffTriggered = input.isActionPressed('takeoff');
    const flapImpulses = input.consumeFlapImpulses();

    // Ground Walking Mechanics (When Grounded on Land)
    if (this.isGrounded) {
      // Takeoff triggered ONLY by T key or Motion Jump Gesture! (Hand flapping does not trigger takeoff)
      if (takeoffTriggered) {
        this.takeoff(heightmap || this.lastHeightmap);
        return;
      }

      // W / S Ground Walking (Forward & Backward)
      let walkDir = 0;
      if (input.isActionActive('forward')) walkDir += 1.0;
      if (input.isActionActive('backward')) walkDir -= 1.0;

      // A / D Ground Turning (Left & Right)
      let turnInput = 0;
      if (input.isActionActive('left')) turnInput += 1.0;   // Turn Left
      if (input.isActionActive('right')) turnInput -= 1.0;  // Turn Right
      if (turnInput === 0 && Math.abs(input.motionTurnAnalog) > 0.05) {
        turnInput = -input.motionTurnAnalog;
      }

      this.currentYaw += turnInput * 2.5 * delta;
      this.currentPitch = THREE.MathUtils.lerp(this.currentPitch, 0, delta * 8.0);
      this.currentRoll = THREE.MathUtils.lerp(this.currentRoll, 0, delta * 8.0);

      const targetWalkSpeed = walkDir * 4.5;
      this.walkSpeed = THREE.MathUtils.lerp(this.walkSpeed, targetWalkSpeed, delta * 6.0);

      const euler = new THREE.Euler(0, this.currentYaw, 0, 'YXZ');
      this.orientation.setFromEuler(euler);
      const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.orientation);

      this.position.x += forward.x * this.walkSpeed * delta;
      this.position.z += forward.z * this.walkSpeed * delta;

      if (heightmap) {
        const terrainY = heightmap.getHeight(this.position.x, this.position.z);
        this.position.y = terrainY + 0.6; // Standing on feet on ground
      }

      this.speed = Math.abs(this.walkSpeed);
      this.velocity.set(forward.x * this.walkSpeed, 0, forward.z * this.walkSpeed);
      return;
    }

    // 1. Check Glide Mode (Hold SHIFT)
    this.isGliding = input.isActionActive('glide');

    // 2. Execute Flap Impulses (1 impulse for Space key, 1 impulse for camera flap gesture)
    if (flapImpulses > 0) {
      for (let i = 0; i < flapImpulses; i++) {
        this.triggerFlap();
      }
    }

    // 3. W / S Pitch Control (In Flight):
    // W = Subtle Head UP (+0.35 rad ~18 deg)
    // S = Tail UP / Head DOWN (-0.75 rad ~43 deg)
    let pitchInput = 0;
    if (input.isActionActive('forward')) pitchInput += 0.35;   // W = Subtle Head UP
    if (input.isActionActive('backward')) pitchInput -= 0.75;  // S = Tail UP / Dive

    // Analog pitch override when motion control is active
    if (pitchInput === 0 && Math.abs(input.motionPitchAnalog) > 0.05) {
      pitchInput = input.motionPitchAnalog > 0
        ? input.motionPitchAnalog * 0.45
        : input.motionPitchAnalog * 0.85;
    }

    // 4. Keyboard / Motion Roll & Yaw Turn control (Left & Right)
    let turnInput = 0;
    if (input.isActionActive('left')) turnInput -= 1.0;   // Left Hand Down / Key A = Bank & Turn Left
    if (input.isActionActive('right')) turnInput += 1.0;  // Right Hand Down / Key D = Bank & Turn Right

    // Analog turn override when motion control is active
    if (turnInput === 0 && Math.abs(input.motionTurnAnalog) > 0.05) {
      turnInput = input.motionTurnAnalog;
    }

    let targetPitch = pitchInput;
    if (!input.isActionActive('forward') && !input.isActionActive('backward') && !this.isFlapping && !this.isGliding) {
      targetPitch = -0.35; // Tail up / head down during idle fall
    }
    targetPitch = THREE.MathUtils.clamp(targetPitch, -Math.PI / 2.5, Math.PI / 2.5);

    const targetRoll = THREE.MathUtils.clamp(turnInput * this.config.maxRollAngle, -this.config.maxRollAngle, this.config.maxRollAngle);

    this.currentPitch = THREE.MathUtils.lerp(this.currentPitch, targetPitch, delta * this.config.pitchSpeed * 3.0);
    this.currentRoll = THREE.MathUtils.lerp(this.currentRoll, targetRoll, delta * this.config.rollSpeed * 3.0);

    // Roll induces aerodynamic turning (Yaw)
    const yawDelta = -this.currentRoll * this.config.yawSpeed * delta;
    this.currentYaw += yawDelta;
  }

  public takeoff(heightmap?: Heightmap): void {
    if (!this.isGrounded) return;

    const map = heightmap || this.lastHeightmap;
    let groundY = Math.max(0, this.position.y - 0.6);
    if (map) {
      groundY = map.getHeight(this.position.x, this.position.z);
    }

    this.isGrounded = false;
    this.isFlapping = true;
    this.flapTimer = 0.5;
    this.takeoffCooldown = 0.0;
    this.speed = 10.0;           // Controlled level forward starting speed
    this.verticalVelocity = 3.5; // Climb velocity

    // Elevate bird to exactly 5 meters high above terrain height
    this.position.y = groundY + 5.0;
  }

  public triggerFlap(): void {
    if (this.isGrounded) {
      this.takeoff(this.lastHeightmap);
      return;
    }

    this.isFlapping = true;
    this.flapTimer = 0.5;

    // Wing flap impulse: acceleration boost + vertical climb lift
    this.speed = THREE.MathUtils.clamp(this.speed + 4.0, 5.0, 24.0);

    if (this.position.y < 300.0) {
      this.verticalVelocity = THREE.MathUtils.clamp(this.verticalVelocity + 2.5, -2.0, 8.0);
    }
  }

  private updateFlightPhysics(delta: number): void {
    if (this.isGrounded) {
      return;
    }

    const input = this.inputManager;
    const euler = new THREE.Euler(this.currentPitch, this.currentYaw, this.currentRoll, 'YXZ');
    this.orientation.setFromEuler(euler);

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.orientation);

    // Glide / Dive / Idle physics state management:
    if (this.isGliding) {
      // GLIDE MODE (Holding SHIFT) - Downward sink force increased by 25% (-3.3 base sink, 0.525 speed factor)
      const pitchFactor = -Math.sin(this.currentPitch);
      this.speed += pitchFactor * 12.0 * delta;
      this.speed = THREE.MathUtils.clamp(this.speed, 4.0, this.config.maxSpeed);

      // Downward force of gliding (+25% increase): -3.3 base sink, 0.525 speed factor
      let targetGlideVertical = -pitchFactor * (this.speed * 0.525) - 3.3;

      // When W is pressed during glide, only grant upward lift if speed > 10 m/s (200% climb lift: +3.6)
      if (input.isActionActive('forward') && this.speed > 10.0 && this.position.y < 300.0) {
        targetGlideVertical += 3.6;
      }

      this.verticalVelocity = THREE.MathUtils.lerp(this.verticalVelocity, targetGlideVertical, delta * 8.0);
    } else if (input.isActionActive('forward')) {
      // W Pressed (Head Up): Grant 200% upward climb lift (3.6 m/s) when speed > 10 m/s!
      if (this.speed > 10.0 && this.position.y < 300.0) {
        this.verticalVelocity = THREE.MathUtils.lerp(this.verticalVelocity, 3.6, delta * 2.5);
      } else {
        // At or below 10 m/s: Pitch head up visually, but gravity pulls bird down
        this.verticalVelocity -= 18.0 * delta;
        this.verticalVelocity = Math.max(-28.0, this.verticalVelocity);
      }
      this.speed = THREE.MathUtils.lerp(this.speed, 0.0, delta * 2.5);
    } else if (input.isActionActive('backward')) {
      // S Pressed: Tail Up -> Dive / Fall DOWN!
      this.speed = THREE.MathUtils.lerp(this.speed, 26.0, delta * 3.0);
      this.verticalVelocity -= 22.0 * delta;
    } else if (this.isFlapping) {
      // FLAPPING MODE - Flap impulse handled in triggerFlap()
    } else {
      // IDLE MODE: Forward momentum decays, gravity pulls bird down
      this.speed = THREE.MathUtils.lerp(this.speed, 0.0, delta * 2.5);
      this.verticalVelocity -= 18.0 * delta;
      this.verticalVelocity = Math.max(-28.0, this.verticalVelocity);
    }

    // Apply horizontal & vertical velocity components to position
    const moveX = forward.x * this.speed * delta;
    const moveZ = forward.z * this.speed * delta;
    const moveY = (this.verticalVelocity + this.externalUpwardForce) * delta;

    this.position.x += moveX;
    this.position.z += moveZ;
    this.position.y += moveY;

    // Hard Altitude Ceiling Clamp at 300 Meters
    if (this.position.y >= 300.0) {
      this.position.y = 300.0;
      this.verticalVelocity = Math.min(0, this.verticalVelocity);
    }

    // Record composite velocity for HUD
    this.velocity.set(moveX / delta, moveY / delta, moveZ / delta);

    // Reset external transient forces
    this.externalUpwardForce = 0;
  }

  private checkCollision(heightmap: Heightmap): void {
    const terrainY = heightmap.getHeight(this.position.x, this.position.z);
    const groundHeight = terrainY + 0.6;

    if (this.position.y <= groundHeight + 0.5) {
      // Calculate total 3D impact velocity combining X, Y (vertical fall), and Z velocities
      const totalImpactSpeed = this.velocity.length();

      // Safe landing threshold: Composite 3D speed (vertical + horizontal) must be <= 10.0 m/s!
      if (totalImpactSpeed <= 10.0) {
        this.landOnGround(groundHeight);
      } else {
        // Impact crash if total speed exceeds 10 m/s
        const displaySpeed = Math.round(totalImpactSpeed);
        this.triggerCrash(`Crashed into terrain at ${displaySpeed} m/s! Slow down total speed below 10 m/s to land safely.`);
      }
    }
  }

  public landOnGround(groundY: number): void {
    this.position.y = groundY;
    this.isGrounded = true;
    this.speed = 0;
    this.walkSpeed = 0;
    this.verticalVelocity = 0;
    this.velocity.set(0, 0, 0);
    this.currentPitch = 0;
    this.currentRoll = 0;
  }

  public triggerCrash(reason: string = 'Collided with an obstacle!'): void {
    if (this.isCrashed) return;

    this.isCrashed = true;
    this.speed = 0;
    this.verticalVelocity = 0;
    this.velocity.set(0, 0, 0);
    this.currentPitch = -Math.PI / 4;

    this.eventBus.emit('player:crashed', reason);
  }

  private updateAnimation(delta: number): void {
    if (this.isGrounded) {
      // Perched standing pose on ground with wings closed
      this.birdModel.setFoldedWings(true);
      this.birdModel.setTailAngle(0);
      return;
    }

    // In flight: unfold wings
    this.birdModel.setFoldedWings(false);

    if (this.flapTimer > 0) {
      this.flapTimer -= delta;
      if (this.flapTimer <= 0) {
        this.isFlapping = false;
      }
    }

    if (this.isCrashed) {
      this.birdModel.setWingFlapAngle(-0.4);
    } else if (this.isFlapping) {
      this.flapAnimationPhase += delta * 22.0;
      const flapAngle = Math.sin(this.flapAnimationPhase) * 0.85;
      this.birdModel.setWingFlapAngle(flapAngle);
    } else if (this.isGliding) {
      this.flapAnimationPhase = 0;
      this.birdModel.setWingFlapAngle(0.1);
    } else {
      const fallSpeed = Math.max(0, -this.verticalVelocity);
      const wingTuck = Math.min(0.5, fallSpeed * 0.03);
      this.birdModel.setWingFlapAngle(-wingTuck);
    }

    this.birdModel.setTailAngle(-this.currentPitch * 0.5);
  }

  private updateModelTransform(): void {
    this.birdModel.mesh.position.copy(this.position);
    this.birdModel.mesh.quaternion.copy(this.orientation);
  }

  public resetPositionOnGround(heightmap?: Heightmap): void {
    const map = heightmap || this.lastHeightmap;
    let groundY = 0;
    if (map) {
      groundY = map.getHeight(0, 0);
    }
    this.position.set(0, groundY + 0.6, 0);
    this.velocity.set(0, 0, 0);
    this.speed = 0;
    this.walkSpeed = 0;
    this.verticalVelocity = 0;
    this.currentPitch = 0;
    this.currentRoll = 0;
    this.currentYaw = 0;
    this.isCrashed = false;
    this.isFlapping = false;
    this.isGliding = false;
    this.isGrounded = true;
    this.takeoffCooldown = 0;
    this.orientation.setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0);
  }

  public resetPosition(x: number = 0, y: number = 0, z: number = 0, heightmap?: Heightmap): void {
    const map = heightmap || this.lastHeightmap;
    let groundY = 0;
    if (map) {
      groundY = map.getHeight(x, z);
    } else {
      groundY = Math.max(0, y - 0.6);
    }
    this.position.set(x, groundY + 0.6, z);
    this.velocity.set(0, 0, 0);
    this.speed = 0;
    this.walkSpeed = 0;
    this.verticalVelocity = 0;
    this.currentPitch = 0;
    this.currentRoll = 0;
    this.currentYaw = 0;
    this.isCrashed = false;
    this.isFlapping = false;
    this.isGliding = false;
    this.isGrounded = true;
    this.takeoffCooldown = 0;
    this.orientation.setFromAxisAngle(new THREE.Vector3(0, 1, 0), 0);
  }
}
