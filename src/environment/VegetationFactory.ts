import * as THREE from 'three';
import { Heightmap } from '../terrain/Heightmap';

export class VegetationFactory {
  public instancedMeshes: THREE.InstancedMesh[] = [];

  constructor(scene: THREE.Scene, heightmap: Heightmap, count: number = 800, range: number = 380) {
    this.generateVegetation(scene, heightmap, count, range);
  }

  private generateVegetation(scene: THREE.Scene, heightmap: Heightmap, count: number, range: number): void {
    // 1. Create Base Geometries & Materials
    const trunkGeo = new THREE.CylinderGeometry(0.3, 0.5, 3.5, 6);
    trunkGeo.translate(0, 1.75, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9, flatShading: true });

    const oakFoliageGeo = new THREE.DodecahedronGeometry(2.0, 1);
    oakFoliageGeo.translate(0, 4.2, 0);
    const oakFoliageMat = new THREE.MeshStandardMaterial({ color: 0x2e6f40, roughness: 0.7, flatShading: true });

    const pineFoliageGeo = new THREE.ConeGeometry(2.2, 5.0, 5);
    pineFoliageGeo.translate(0, 4.0, 0);
    const pineFoliageMat = new THREE.MeshStandardMaterial({ color: 0x1e4620, roughness: 0.8, flatShading: true });

    const rockGeo = new THREE.DodecahedronGeometry(1.5, 1);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x687078, roughness: 0.8, flatShading: true });

    const oakTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    const oakLeaves = new THREE.InstancedMesh(oakFoliageGeo, oakFoliageMat, count);
    const pineTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    const pineLeaves = new THREE.InstancedMesh(pineFoliageGeo, pineFoliageMat, count);
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, count);

    [oakTrunks, oakLeaves, pineTrunks, pineLeaves, rocks].forEach(m => {
      m.castShadow = true;
      m.receiveShadow = true;
    });

    let oakIdx = 0;
    let pineIdx = 0;
    let rockIdx = 0;

    const dummy = new THREE.Object3D();

    for (let i = 0; i < count * 3; i++) {
      const rx = (Math.random() - 0.5) * range;
      const rz = (Math.random() - 0.5) * range;
      const h = heightmap.getHeight(rx, rz);

      if (h <= 2.2 || h >= 34.0) continue;

      const normal = heightmap.getNormal(rx, rz);
      const slope = 1.0 - normal.y;

      if (slope > 0.4) {
        if (rockIdx < count) {
          dummy.position.set(rx, h + 0.5, rz);
          const scale = 0.6 + Math.random() * 1.5;
          dummy.scale.set(scale, scale * (0.8 + Math.random() * 0.5), scale);
          dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
          dummy.updateMatrix();
          rocks.setMatrixAt(rockIdx++, dummy.matrix);
        }
      } else if (h > 18.0) {
        if (pineIdx < count) {
          dummy.position.set(rx, h, rz);
          const scale = 0.7 + Math.random() * 0.6;
          dummy.scale.set(scale, scale * (0.9 + Math.random() * 0.4), scale);
          dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
          dummy.updateMatrix();
          pineTrunks.setMatrixAt(pineIdx, dummy.matrix);
          pineLeaves.setMatrixAt(pineIdx++, dummy.matrix);
        }
      } else {
        if (oakIdx < count) {
          dummy.position.set(rx, h, rz);
          const scale = 0.8 + Math.random() * 0.7;
          dummy.scale.set(scale, scale, scale);
          dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
          dummy.updateMatrix();
          oakTrunks.setMatrixAt(oakIdx, dummy.matrix);
          oakLeaves.setMatrixAt(oakIdx++, dummy.matrix);
        }
      }
    }

    oakTrunks.count = oakIdx;
    oakLeaves.count = oakIdx;
    pineTrunks.count = pineIdx;
    pineLeaves.count = pineIdx;
    rocks.count = rockIdx;

    [oakTrunks, oakLeaves, pineTrunks, pineLeaves, rocks].forEach(m => {
      m.instanceMatrix.needsUpdate = true;
      scene.add(m);
      this.instancedMeshes.push(m);
    });
  }
}
