import * as THREE from 'three';
import { Heightmap } from '../terrain/Heightmap';

export class Chunk {
  public chunkX: number;
  public chunkZ: number;
  public size: number;
  public key: string;
  public group: THREE.Group;
  private isLoaded: boolean = false;

  constructor(chunkX: number, chunkZ: number, size: number = 160) {
    this.chunkX = chunkX;
    this.chunkZ = chunkZ;
    this.size = size;
    this.key = `${chunkX},${chunkZ}`;
    this.group = new THREE.Group();
    this.group.name = `Chunk_${this.key}`;
  }

  public build(heightmap: Heightmap, scene: THREE.Scene): void {
    if (this.isLoaded) return;

    const segments = 32; // Optimized per-chunk resolution
    const geometry = new THREE.PlaneGeometry(this.size, this.size, segments, segments);
    geometry.rotateX(-Math.PI / 2);

    const worldOffsetX = this.chunkX * this.size;
    const worldOffsetZ = this.chunkZ * this.size;

    const posAttr = geometry.attributes.position;
    const vertexCount = posAttr.count;
    const colors: number[] = [];

    const sandColor = new THREE.Color(0xded09e);
    const grassColor = new THREE.Color(0x3e7a3b);
    const forestColor = new THREE.Color(0x275225);
    const rockColor = new THREE.Color(0x6e757c);
    const snowColor = new THREE.Color(0xf0f4f8);

    for (let i = 0; i < vertexCount; i++) {
      const lx = posAttr.getX(i);
      const lz = posAttr.getZ(i);
      const wx = lx + worldOffsetX;
      const wz = lz + worldOffsetZ;

      const h = heightmap.getHeight(wx, wz);
      posAttr.setY(i, h);

      const normal = heightmap.getNormal(wx, wz);
      const slope = 1.0 - normal.y;

      const c = new THREE.Color();
      if (h < 2.0) {
        c.copy(sandColor);
      } else if (h < 18.0) {
        if (slope > 0.45) c.copy(rockColor);
        else c.lerpColors(grassColor, forestColor, (h - 2.0) / 16.0);
      } else if (h < 32.0) {
        if (slope > 0.35) c.copy(rockColor);
        else c.lerpColors(forestColor, rockColor, (h - 18.0) / 14.0);
      } else {
        if (slope > 0.5) c.copy(rockColor);
        else c.lerpColors(rockColor, snowColor, Math.min(1.0, (h - 32.0) / 10.0));
      }

      colors.push(c.r, c.g, c.b);
    }

    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
      metalness: 0.05,
      flatShading: true
    });

    const terrainMesh = new THREE.Mesh(geometry, material);
    terrainMesh.receiveShadow = true;
    terrainMesh.castShadow = true;
    terrainMesh.position.set(worldOffsetX, 0, worldOffsetZ);
    this.group.add(terrainMesh);

    // Build vegetation for chunk
    this.buildChunkVegetation(heightmap, worldOffsetX, worldOffsetZ);

    scene.add(this.group);
    this.isLoaded = true;
  }

  private buildChunkVegetation(heightmap: Heightmap, offsetX: number, offsetZ: number): void {
    const treeCount = 40;
    const trunkGeo = new THREE.CylinderGeometry(0.3, 0.5, 3.5, 6);
    trunkGeo.translate(0, 1.75, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9, flatShading: true });

    const oakFoliageGeo = new THREE.DodecahedronGeometry(2.0, 1);
    oakFoliageGeo.translate(0, 4.2, 0);
    const oakFoliageMat = new THREE.MeshStandardMaterial({ color: 0x2e6f40, roughness: 0.7, flatShading: true });

    const oakTrunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const oakLeaves = new THREE.InstancedMesh(oakFoliageGeo, oakFoliageMat, treeCount);

    const dummy = new THREE.Object3D();
    let idx = 0;

    // Deterministic chunk seed pseudo random generator
    const chunkSeed = Math.abs(Math.sin(this.chunkX * 12.9898 + this.chunkZ * 78.233) * 43758.5453);
    let seedState = chunkSeed;
    const pseudoRand = () => {
      seedState = (seedState * 9301 + 49297) % 233280;
      return seedState / 233280;
    };

    for (let i = 0; i < treeCount; i++) {
      const wx = offsetX + (pseudoRand() - 0.5) * (this.size - 10);
      const wz = offsetZ + (pseudoRand() - 0.5) * (this.size - 10);
      const h = heightmap.getHeight(wx, wz);

      if (h <= 2.5 || h >= 32.0) continue;
      const normal = heightmap.getNormal(wx, wz);
      if (1.0 - normal.y > 0.4) continue;

      dummy.position.set(wx - offsetX, h, wz - offsetZ);
      const scale = 0.7 + pseudoRand() * 0.6;
      dummy.scale.set(scale, scale, scale);
      dummy.rotation.set(0, pseudoRand() * Math.PI * 2, 0);
      dummy.updateMatrix();

      oakTrunks.setMatrixAt(idx, dummy.matrix);
      oakLeaves.setMatrixAt(idx++, dummy.matrix);
    }

    oakTrunks.count = idx;
    oakLeaves.count = idx;
    oakTrunks.instanceMatrix.needsUpdate = true;
    oakLeaves.instanceMatrix.needsUpdate = true;

    oakTrunks.position.set(offsetX, 0, offsetZ);
    oakLeaves.position.set(offsetX, 0, offsetZ);

    this.group.add(oakTrunks);
    this.group.add(oakLeaves);
  }

  public destroy(scene: THREE.Scene): void {
    if (!this.isLoaded) return;
    scene.remove(this.group);

    // Dispose geometries and materials
    this.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
        if (obj.geometry) obj.geometry.dispose();
      }
    });

    this.isLoaded = false;
  }
}
