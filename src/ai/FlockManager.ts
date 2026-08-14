import * as THREE from 'three';
import { Boid } from './Boid';
import { Heightmap } from '../terrain/Heightmap';

export class FlockManager {
  public boids: Boid[] = [];
  public scene: THREE.Scene;
  public heightmap: Heightmap;

  constructor(scene: THREE.Scene, heightmap: Heightmap, count: number = 30) {
    this.scene = scene;
    this.heightmap = heightmap;

    for (let i = 0; i < count; i++) {
      const pos = new THREE.Vector3(
        (Math.random() - 0.5) * 150,
        35 + Math.random() * 25,
        (Math.random() - 0.5) * 150
      );
      const boid = new Boid(pos);
      this.boids.push(boid);
      scene.add(boid.mesh);
    }
  }

  public update(delta: number): void {
    const neighborRadius = 25.0;
    const separationRadius = 8.0;

    for (let i = 0; i < this.boids.length; i++) {
      const boid = this.boids[i];

      const sep = new THREE.Vector3();
      const ali = new THREE.Vector3();
      const coh = new THREE.Vector3();

      let neighborCount = 0;
      let sepCount = 0;

      for (let j = 0; j < this.boids.length; j++) {
        if (i === j) continue;
        const other = this.boids[j];
        const dist = boid.position.distanceTo(other.position);

        if (dist > 0 && dist < neighborRadius) {
          ali.add(other.velocity);
          coh.add(other.position);
          neighborCount++;

          if (dist < separationRadius) {
            const diff = boid.position.clone().sub(other.position).normalize().divideScalar(dist);
            sep.add(diff);
            sepCount++;
          }
        }
      }

      if (neighborCount > 0) {
        ali.divideScalar(neighborCount).normalize().multiplyScalar(boid.maxSpeed).sub(boid.velocity);
        coh.divideScalar(neighborCount).sub(boid.position).normalize().multiplyScalar(boid.maxSpeed).sub(boid.velocity);
      }

      if (sepCount > 0) {
        sep.divideScalar(sepCount).normalize().multiplyScalar(boid.maxSpeed).sub(boid.velocity);
      }

      // Weight forces
      sep.multiplyScalar(1.8);
      ali.multiplyScalar(1.0);
      coh.multiplyScalar(1.0);

      boid.applyForce(sep);
      boid.applyForce(ali);
      boid.applyForce(coh);

      boid.update(delta, this.heightmap);
    }
  }
}
