import * as THREE from 'three';
import { FlightController } from '../flight/FlightController';

export interface ThermalZoneData {
  position: THREE.Vector3; // Ground center (x, y, z)
  radius: number;
  maxHeight: number;
  upwardForce: number;
}

export class ThermalZone {
  public data: ThermalZoneData;
  public particleMesh: THREE.Points;
  private particlePositions: Float32Array;

  constructor(scene: THREE.Scene, data: ThermalZoneData) {
    this.data = data;

    // Create subtle rising particle column
    const particleCount = 40;
    const geometry = new THREE.BufferGeometry();
    this.particlePositions = new Float32Array(particleCount * 3);

    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * data.radius * 0.8;
      const x = data.position.x + Math.cos(angle) * r;
      const y = data.position.y + Math.random() * data.maxHeight;
      const z = data.position.z + Math.sin(angle) * r;

      this.particlePositions[i * 3] = x;
      this.particlePositions[i * 3 + 1] = y;
      this.particlePositions[i * 3 + 2] = z;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(this.particlePositions, 3));

    const material = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.8,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
    });

    this.particleMesh = new THREE.Points(geometry, material);
    scene.add(this.particleMesh);
  }

  public update(delta: number): void {
    // Animate rising thermal particles
    const pos = this.particleMesh.geometry.attributes.position as THREE.BufferAttribute;
    const array = pos.array as Float32Array;

    for (let i = 0; i < array.length / 3; i++) {
      array[i * 3 + 1] += delta * 12.0; // Rise upward
      if (array[i * 3 + 1] > this.data.position.y + this.data.maxHeight) {
        array[i * 3 + 1] = this.data.position.y; // Wrap around to bottom
      }
    }
    pos.needsUpdate = true;
  }
}

export class ThermalSystem {
  public thermals: ThermalZone[] = [];

  public createThermal(scene: THREE.Scene, position: THREE.Vector3, radius: number = 25, maxHeight: number = 180, upwardForce: number = 18.0): ThermalZone {
    const thermal = new ThermalZone(scene, { position, radius, maxHeight, upwardForce });
    this.thermals.push(thermal);
    return thermal;
  }

  public update(flightController: FlightController, delta: number): void {
    const birdPos = flightController.position;

    for (const thermal of this.thermals) {
      thermal.update(delta);

      const dXZ = Math.hypot(birdPos.x - thermal.data.position.x, birdPos.z - thermal.data.position.z);
      const inHeight = birdPos.y >= thermal.data.position.y && birdPos.y <= thermal.data.position.y + thermal.data.maxHeight;

      if (dXZ < thermal.data.radius && inHeight) {
        // Quadratic falloff from thermal center
        const normalizedDist = dXZ / thermal.data.radius;
        const liftFactor = Math.pow(1.0 - normalizedDist, 2.0);
        const force = thermal.data.upwardForce * liftFactor;

        // Apply upward lift force to flight controller
        flightController.externalUpwardForce += force;
      }
    }
  }
}
