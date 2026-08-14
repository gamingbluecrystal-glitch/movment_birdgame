import * as THREE from 'three';
import { BirdModel } from '../birds/BirdModel';
import { Heightmap } from '../terrain/Heightmap';

export class Boid {
  public position: THREE.Vector3;
  public velocity: THREE.Vector3;
  public acceleration: THREE.Vector3 = new THREE.Vector3();
  public mesh: THREE.Group;
  private birdModel: BirdModel;

  public maxSpeed: number = 18.0;
  public minSpeed: number = 10.0;
  public maxForce: number = 12.0;

  private flapPhase: number = Math.random() * Math.PI * 2;

  constructor(position: THREE.Vector3) {
    this.position = position.clone();
    this.velocity = new THREE.Vector3(
      (Math.random() - 0.5) * 10,
      (Math.random() - 0.5) * 2,
      (Math.random() - 0.5) * 10
    ).normalize().multiplyScalar(14.0);

    this.birdModel = new BirdModel({
      body: 0xd90429,      // Crimson red AI bird
      wings: 0xef233c,     // Coral wings
      belly: 0xedf2f4,
      beak: 0xffb703,
      eyes: 0x111111
    });

    this.mesh = this.birdModel.mesh;
    this.mesh.scale.set(0.7, 0.7, 0.7); // Smaller species than player eagle
    this.mesh.position.copy(this.position);
  }

  public applyForce(force: THREE.Vector3): void {
    this.acceleration.add(force);
  }

  public update(delta: number, heightmap: Heightmap): void {
    // Terrain Avoidance
    const terrainY = heightmap.getHeight(this.position.x, this.position.z);
    if (this.position.y < terrainY + 12.0) {
      const upForce = new THREE.Vector3(0, (terrainY + 12.0 - this.position.y) * 2.5, 0);
      this.applyForce(upForce);
    }

    // Physics step
    this.velocity.addScaledVector(this.acceleration, delta);
    const speed = THREE.MathUtils.clamp(this.velocity.length(), this.minSpeed, this.maxSpeed);
    this.velocity.normalize().multiplyScalar(speed);

    this.position.addScaledVector(this.velocity, delta);
    this.acceleration.set(0, 0, 0);

    // Update mesh transform
    this.mesh.position.copy(this.position);

    // Orient mesh toward velocity vector
    const targetQuaternion = new THREE.Quaternion();
    const lookMatrix = new THREE.Matrix4();
    const eye = this.position;
    const target = this.position.clone().add(this.velocity);
    const up = new THREE.Vector3(0, 1, 0);
    lookMatrix.lookAt(eye, target, up);
    targetQuaternion.setFromRotationMatrix(lookMatrix);

    this.mesh.quaternion.slerp(targetQuaternion, delta * 6.0);

    // Wing flap animation
    this.flapPhase += delta * 12.0;
    this.birdModel.setWingFlapAngle(Math.sin(this.flapPhase) * 0.5);
  }
}
