import * as THREE from 'three';
import { EventBus } from '../core/EventBus';
import { InputManager } from '../core/InputManager';

export const CameraMode = {
  ThirdPersonFollow: 0,
  FreeLook: 1
} as const;

export type CameraMode = typeof CameraMode[keyof typeof CameraMode];

export interface CameraConfig {
  followDistance: number;
  followHeight: number;
  lookAtOffset: THREE.Vector3;
  positionLerpSpeed: number;
  rotationLerpSpeed: number;
  freeLookSensitivity: number;
}

export const DEFAULT_CAMERA_CONFIG: CameraConfig = {
  followDistance: 10.0,
  followHeight: 3.2,
  lookAtOffset: new THREE.Vector3(0, 0.8, -2.0),
  positionLerpSpeed: 7.0,
  rotationLerpSpeed: 9.0,
  freeLookSensitivity: 0.003
};

export class CameraController {
  public camera: THREE.PerspectiveCamera;
  public target: THREE.Object3D;
  public mode: CameraMode = CameraMode.ThirdPersonFollow;
  public config: CameraConfig;

  private currentPosition: THREE.Vector3 = new THREE.Vector3();
  private currentLookAt: THREE.Vector3 = new THREE.Vector3();

  // Free look angles
  private freeLookYaw: number = 0;
  private freeLookPitch: number = 0;

  private inputManager: InputManager;
  private eventBus = EventBus.getInstance();

  constructor(camera: THREE.PerspectiveCamera, target: THREE.Object3D, config: CameraConfig = DEFAULT_CAMERA_CONFIG) {
    this.camera = camera;
    this.target = target;
    this.config = { ...config };
    this.inputManager = InputManager.getInstance();

    this.currentPosition.copy(camera.position);
    this.currentLookAt.copy(target.position);

    // Listen for toggle camera event
    this.eventBus.on('input:toggleCamera', () => {
      this.toggleMode();
    });
  }

  public toggleMode(): void {
    if (this.mode === CameraMode.ThirdPersonFollow) {
      this.mode = CameraMode.FreeLook;
      this.freeLookYaw = 0;
      this.freeLookPitch = 0;
      console.log('Camera switched to Free-Look Mode');
    } else {
      this.mode = CameraMode.ThirdPersonFollow;
      console.log('Camera switched to Third-Person Follow Mode');
    }
  }

  public update(delta: number): void {
    if (!this.target) return;

    if (this.mode === CameraMode.ThirdPersonFollow) {
      this.updateThirdPersonFollow(delta);
    } else {
      this.updateFreeLook(delta);
    }

    this.inputManager.update();
  }

  private updateThirdPersonFollow(delta: number): void {
    // Extract bird's yaw rotation angle, ignoring bank roll so camera stays level with horizon
    const birdEuler = new THREE.Euler().setFromQuaternion(this.target.quaternion, 'YXZ');
    const horizontalRotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), birdEuler.y);

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(horizontalRotation);
    const worldUp = new THREE.Vector3(0, 1, 0);

    // Position camera behind bird looking forward
    const idealPosition = this.target.position
      .clone()
      .addScaledVector(forward, -this.config.followDistance)
      .addScaledVector(worldUp, this.config.followHeight);

    // Look at point ahead of bird
    const idealLookAt = this.target.position
      .clone()
      .addScaledVector(forward, 3.0)
      .addScaledVector(worldUp, 0.6);

    // Smooth lerp
    const posLerp = 1.0 - Math.exp(-this.config.positionLerpSpeed * delta);
    const rotLerp = 1.0 - Math.exp(-this.config.rotationLerpSpeed * delta);

    this.currentPosition.lerp(idealPosition, posLerp);
    this.currentLookAt.lerp(idealLookAt, rotLerp);

    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);
  }

  private updateFreeLook(delta: number): void {
    const orbitDistance = this.config.followDistance;
    const offset = new THREE.Vector3(
      Math.sin(this.freeLookYaw) * Math.cos(this.freeLookPitch) * orbitDistance,
      Math.sin(this.freeLookPitch) * orbitDistance + this.config.followHeight,
      Math.cos(this.freeLookYaw) * Math.cos(this.freeLookPitch) * orbitDistance
    );

    const idealPosition = this.target.position.clone().add(offset);
    const idealLookAt = this.target.position.clone().add(new THREE.Vector3(0, 1, 0));

    const posLerp = 1.0 - Math.exp(-this.config.positionLerpSpeed * delta);
    this.currentPosition.lerp(idealPosition, posLerp);
    this.currentLookAt.lerp(idealLookAt, posLerp);

    this.camera.position.copy(this.currentPosition);
    this.camera.lookAt(this.currentLookAt);
  }
}
