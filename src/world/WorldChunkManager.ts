import * as THREE from 'three';
import { Chunk } from './Chunk';
import { Heightmap } from '../terrain/Heightmap';

export class WorldChunkManager {
  public scene: THREE.Scene;
  public heightmap: Heightmap;
  public chunkSize: number;
  private activeChunks: Map<string, Chunk> = new Map();
  private isInitialized: boolean = false;

  constructor(scene: THREE.Scene, heightmap: Heightmap, chunkSize: number = 100) {
    this.scene = scene;
    this.heightmap = heightmap;
    this.chunkSize = chunkSize;
    this.buildFixedIslandWorld();
  }

  private buildFixedIslandWorld(): void {
    if (this.isInitialized) return;

    // Fixed 5x5 chunk grid centered at (0,0) -> (-2 to +2), total 500m x 500m area
    for (let cx = -2; cx <= 2; cx++) {
      for (let cz = -2; cz <= 2; cz++) {
        const key = `${cx},${cz}`;
        const chunk = new Chunk(cx, cz, this.chunkSize);
        chunk.build(this.heightmap, this.scene);
        this.activeChunks.set(key, chunk);
      }
    }

    this.isInitialized = true;
  }

  public update(_playerPosition: THREE.Vector3): void {
    // Fixed bounded 4x island map - no dynamic streaming outside 5x5 grid
  }
}
