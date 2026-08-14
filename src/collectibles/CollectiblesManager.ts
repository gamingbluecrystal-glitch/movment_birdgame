import * as THREE from 'three';
import { EventBus } from '../core/EventBus';

export interface Feather {
  id: string;
  mesh: THREE.Mesh;
  position: THREE.Vector3;
  collected: boolean;
}

export class CollectiblesManager {
  public feathers: Feather[] = [];
  public totalCollected: number = 0;
  private scene: THREE.Scene;
  private eventBus = EventBus.getInstance();

  constructor(scene: THREE.Scene) {
    this.scene = scene;
    this.initFeathers();
  }

  private initFeathers(): void {
    const featherLocations = [
      new THREE.Vector3(0, 34, 5),      // Nest area
      new THREE.Vector3(120, 26, -135), // Ancient Ruins
      new THREE.Vector3(-180, 45, -205),// Mountain Peak
      new THREE.Vector3(190, 12, 155), // Crystal Falls
      new THREE.Vector3(-80, 28, 90),   // High Pine Canopy
      new THREE.Vector3(70, 18, 110)    // Lowland Valley
    ];

    const featherShape = new THREE.Shape();
    featherShape.moveTo(0, 0);
    featherShape.quadraticCurveTo(0.2, 0.5, 0.1, 1.2);
    featherShape.quadraticCurveTo(0, 1.5, -0.1, 1.2);
    featherShape.quadraticCurveTo(-0.2, 0.5, 0, 0);

    const featherGeo = new THREE.ExtrudeGeometry(featherShape, { depth: 0.02, bevelEnabled: true, bevelSize: 0.01 });
    const featherMat = new THREE.MeshStandardMaterial({
      color: 0xffd166, // Glowing golden amber
      metalness: 0.6,
      roughness: 0.2,
      emissive: 0xffaa00,
      emissiveIntensity: 0.4
    });

    featherLocations.forEach((pos, idx) => {
      const mesh = new THREE.Mesh(featherGeo, featherMat);
      mesh.position.copy(pos);
      mesh.scale.set(1.5, 1.5, 1.5);
      this.scene.add(mesh);

      this.feathers.push({
        id: `feather_${idx}`,
        mesh,
        position: pos.clone(),
        collected: false
      });
    });
  }

  public update(playerPosition: THREE.Vector3, elapsed: number, delta: number): void {
    for (const feather of this.feathers) {
      if (feather.collected) continue;

      // Animate floating feather spin & bobbing
      feather.mesh.rotation.y += delta * 2.0;
      feather.mesh.position.y = feather.position.y + Math.sin(elapsed * 3.0 + parseInt(feather.id.split('_')[1])) * 0.4;

      // Check player pickup
      const dist = playerPosition.distanceTo(feather.mesh.position);
      if (dist < 4.5) {
        feather.collected = true;
        this.scene.remove(feather.mesh);
        this.totalCollected++;
        this.eventBus.emit('collectible:feather', this.totalCollected);
        console.log(`Collected Golden Feather! Total: ${this.totalCollected}`);
      }
    }
  }
}
