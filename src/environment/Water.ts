import * as THREE from 'three';

export class Water {
  public mesh: THREE.Mesh;
  private material: THREE.MeshStandardMaterial;
  public waterLevel: number;

  constructor(size: number = 600, waterLevel: number = 1.5) {
    this.waterLevel = waterLevel;

    const geometry = new THREE.PlaneGeometry(size, size, 32, 32);
    geometry.rotateX(-Math.PI / 2);

    this.material = new THREE.MeshStandardMaterial({
      color: 0x1b4965,      // Ocean blue
      roughness: 0.1,
      metalness: 0.8,
      transparent: true,
      opacity: 0.82
    });

    this.mesh = new THREE.Mesh(geometry, this.material);
    this.mesh.position.y = waterLevel;
    this.mesh.receiveShadow = true;
    this.mesh.name = 'WaterPlane';
  }

  public update(elapsed: number): void {
    // Subtle wave animation pulse
    this.mesh.position.y = this.waterLevel + Math.sin(elapsed * 1.5) * 0.12;
  }
}
