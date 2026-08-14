import * as THREE from 'three';

export const WeatherType = {
  Clear: 'Clear',
  Cloudy: 'Cloudy',
  Rain: 'Rain',
  Fog: 'Fog',
  Storm: 'Storm'
} as const;

export type WeatherType = typeof WeatherType[keyof typeof WeatherType];

export class WeatherSystem {
  public scene: THREE.Scene;
  public currentWeather: WeatherType = WeatherType.Clear;

  private rainPoints: THREE.Points | null = null;
  private rainPositions: Float32Array | null = null;
  private rainCount: number = 1200;

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.createRainSystem();
  }

  private createRainSystem(): void {
    const geometry = new THREE.BufferGeometry();
    this.rainPositions = new Float32Array(this.rainCount * 3);

    for (let i = 0; i < this.rainCount; i++) {
      this.rainPositions[i * 3] = (Math.random() - 0.5) * 120;
      this.rainPositions[i * 3 + 1] = Math.random() * 80;
      this.rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 120;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(this.rainPositions, 3));

    const material = new THREE.PointsMaterial({
      color: 0x90b0d0,
      size: 0.8,
      transparent: true,
      opacity: 0.6,
    });

    this.rainPoints = new THREE.Points(geometry, material);
    this.rainPoints.visible = false;
    this.scene.add(this.rainPoints);
  }

  public setWeather(weather: WeatherType): void {
    this.currentWeather = weather;

    if (this.rainPoints) {
      this.rainPoints.visible = (weather === WeatherType.Rain || weather === WeatherType.Storm);
    }

    if (this.scene.fog instanceof THREE.FogExp2) {
      if (weather === WeatherType.Fog) {
        this.scene.fog.density = 0.006;
      } else if (weather === WeatherType.Storm) {
        this.scene.fog.density = 0.0035;
      } else {
        this.scene.fog.density = 0.0015;
      }
    }
  }

  public update(playerPos: THREE.Vector3, delta: number): void {
    if (!this.rainPoints || !this.rainPositions || !this.rainPoints.visible) return;

    // Center rain box around player
    this.rainPoints.position.set(playerPos.x, 0, playerPos.z);

    const pos = this.rainPoints.geometry.attributes.position as THREE.BufferAttribute;
    const array = pos.array as Float32Array;

    const speed = this.currentWeather === WeatherType.Storm ? 75.0 : 45.0;

    for (let i = 0; i < this.rainCount; i++) {
      array[i * 3 + 1] -= delta * speed;
      if (array[i * 3 + 1] < playerPos.y - 30) {
        array[i * 3 + 1] = playerPos.y + 50;
      }
    }
    pos.needsUpdate = true;
  }
}
