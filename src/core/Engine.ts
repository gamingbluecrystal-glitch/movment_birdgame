import * as THREE from 'three';
import { Clock } from './Clock';

export type UpdateCallback = (delta: number, elapsed: number) => void;

export class Engine {
  public scene: THREE.Scene;
  public camera: THREE.PerspectiveCamera;
  public renderer: THREE.WebGLRenderer;
  public clock: Clock;

  private updateCallbacks: UpdateCallback[] = [];
  private isRunning: boolean = false;
  private animationFrameId: number | null = null;

  constructor(canvas: HTMLCanvasElement) {
    // 1. Create Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x87ceeb); // Sky blue baseline
    this.scene.fog = new THREE.FogExp2(0x87ceeb, 0.0015);

    // 2. Create Camera
    const fov = 60;
    const aspect = window.innerWidth / window.innerHeight;
    const near = 0.1;
    const far = 5000;
    this.camera = new THREE.PerspectiveCamera(fov, aspect, near, far);
    this.camera.position.set(0, 15, 30);

    // 3. Create WebGLRenderer
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;

    // 4. Clock
    this.clock = new Clock();

    // 5. Setup basic lighting for 3D scene
    this.setupBaseLighting();

    // 6. Handle Window Resizing
    window.addEventListener('resize', this.onWindowResize.bind(this));
  }

  private setupBaseLighting(): void {
    const ambientLight = new THREE.AmbientLight(0xdff0ff, 0.6);
    this.scene.add(ambientLight);

    const sunLight = new THREE.DirectionalLight(0xfff5ea, 1.4);
    sunLight.position.set(100, 200, 100);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 0.5;
    sunLight.shadow.camera.far = 1000;
    const d = 150;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    this.scene.add(sunLight);

    // Hemisphere light for natural sky/ground contrast
    const hemiLight = new THREE.HemisphereLight(0x7090b0, 0x305020, 0.4);
    this.scene.add(hemiLight);
  }

  public addUpdateCallback(callback: UpdateCallback): void {
    this.updateCallbacks.push(callback);
  }

  public removeUpdateCallback(callback: UpdateCallback): void {
    const idx = this.updateCallbacks.indexOf(callback);
    if (idx !== -1) {
      this.updateCallbacks.splice(idx, 1);
    }
  }

  public start(): void {
    if (this.isRunning) return;
    this.isRunning = true;
    this.loop();
  }

  public stop(): void {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
  }

  private loop = (): void => {
    if (!this.isRunning) return;

    const delta = this.clock.tick();
    const elapsed = this.clock.getElapsed();

    for (let i = 0; i < this.updateCallbacks.length; i++) {
      this.updateCallbacks[i](delta, elapsed);
    }

    this.renderer.render(this.scene, this.camera);
    this.animationFrameId = requestAnimationFrame(this.loop);
  };

  private onWindowResize(): void {
    const width = window.innerWidth;
    const height = window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }
}
