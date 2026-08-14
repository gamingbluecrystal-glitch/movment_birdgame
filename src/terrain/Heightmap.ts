import { createNoise2D } from 'simplex-noise';
import * as THREE from 'three';

export interface HeightmapOptions {
  seed?: number;
  scale?: number;
  maxHeight?: number;
  octaves?: number;
  persistence?: number;
  lacunarity?: number;
  islandRadius?: number;
}

export class Heightmap {
  private noise2D: (x: number, y: number) => number;
  public scale: number;
  public maxHeight: number;
  public octaves: number;
  public persistence: number;
  public lacunarity: number;
  public islandRadius: number;

  constructor(options: HeightmapOptions = {}) {
    const seed = options.seed ?? 1337;
    const prng = () => {
      const x = Math.sin(seed) * 10000;
      return x - Math.floor(x);
    };
    this.noise2D = createNoise2D(prng);

    this.scale = options.scale ?? 220;
    this.maxHeight = options.maxHeight ?? 48;
    this.octaves = options.octaves ?? 4;
    this.persistence = options.persistence ?? 0.5;
    this.lacunarity = options.lacunarity ?? 2.0;
    this.islandRadius = options.islandRadius ?? 240; // 4x map area (240m radius)
  }

  public getHeight(x: number, z: number): number {
    const distFromCenter = Math.sqrt(x * x + z * z);
    if (distFromCenter >= this.islandRadius) {
      return 0; // Ocean water outside island boundary
    }

    // 1. Central mountain island base elevation curve (Highest peak centered at 0,0)
    const normalizedDist = distFromCenter / this.islandRadius;
    const baseDome = Math.pow(Math.max(0, 1.0 - normalizedDist), 1.3) * (this.maxHeight * 0.75);

    // 2. Procedural noise detail across terrain
    let amplitude = 1.0;
    let frequency = 1.0 / this.scale;
    let noiseHeight = 0;
    let maxPossibleHeight = 0;

    for (let i = 0; i < this.octaves; i++) {
      const sampleX = x * frequency;
      const sampleZ = z * frequency;
      const n = this.noise2D(sampleX, sampleZ);

      noiseHeight += n * amplitude;
      maxPossibleHeight += amplitude;

      amplitude *= this.persistence;
      frequency *= this.lacunarity;
    }

    const normalizedNoise = (noiseHeight / maxPossibleHeight + 1) / 2;
    const noiseDetail = normalizedNoise * (this.maxHeight * 0.35);

    // 3. Smooth perimeter shoreline falloff
    let edgeMask = 1.0;
    if (distFromCenter > this.islandRadius - 45) {
      const t = (distFromCenter - (this.islandRadius - 45)) / 45;
      edgeMask = Math.max(0, 1.0 - t);
    }

    const finalHeight = (baseDome + noiseDetail) * edgeMask;
    return Math.max(0, finalHeight);
  }

  public getNormal(x: number, z: number, eps: number = 0.5): THREE.Vector3 {
    const hL = this.getHeight(x - eps, z);
    const hR = this.getHeight(x + eps, z);
    const hD = this.getHeight(x, z - eps);
    const hU = this.getHeight(x, z + eps);

    const normal = new THREE.Vector3(hL - hR, 2.0 * eps, hD - hU);
    return normal.normalize();
  }
}
