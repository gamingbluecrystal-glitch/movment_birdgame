import * as THREE from 'three';
import { Heightmap } from './Heightmap';

export class TerrainMesh {
  public mesh: THREE.Mesh;
  public heightmap: Heightmap;
  public size: number;
  public segments: number;

  constructor(heightmap: Heightmap, size: number = 400, segments: number = 120) {
    this.heightmap = heightmap;
    this.size = size;
    this.segments = segments;

    const geometry = new THREE.PlaneGeometry(size, size, segments, segments);
    geometry.rotateX(-Math.PI / 2); // Lay flat on XZ plane

    const posAttr = geometry.attributes.position;
    const vertexCount = posAttr.count;

    const colors: number[] = [];

    const sandColor = new THREE.Color(0xded09e);   // Beach sand
    const grassColor = new THREE.Color(0x3e7a3b);  // Grassland green
    const forestColor = new THREE.Color(0x275225); // Deep forest green
    const rockColor = new THREE.Color(0x6e757c);   // Mountain rock
    const snowColor = new THREE.Color(0xf0f4f8);   // Snow cap white

    for (let i = 0; i < vertexCount; i++) {
      const vx = posAttr.getX(i);
      const vz = posAttr.getZ(i);

      const height = this.heightmap.getHeight(vx, vz);
      posAttr.setY(i, height);

      // Compute slope
      const normal = this.heightmap.getNormal(vx, vz);
      const slope = 1.0 - normal.y; // 0 = flat, 1 = vertical cliff

      // Color blending based on height and slope
      const c = new THREE.Color();

      if (height < 2.0) {
        c.copy(sandColor);
      } else if (height < 18.0) {
        if (slope > 0.45) {
          c.copy(rockColor);
        } else {
          const t = (height - 2.0) / 16.0;
          c.lerpColors(grassColor, forestColor, t);
        }
      } else if (height < 32.0) {
        if (slope > 0.35) {
          c.copy(rockColor);
        } else {
          const t = (height - 18.0) / 14.0;
          c.lerpColors(forestColor, rockColor, t);
        }
      } else {
        if (slope > 0.5) {
          c.copy(rockColor);
        } else {
          const t = Math.min(1.0, (height - 32.0) / 10.0);
          c.lerpColors(rockColor, snowColor, t);
        }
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

    this.mesh = new THREE.Mesh(geometry, material);
    this.mesh.receiveShadow = true;
    this.mesh.castShadow = true;
    this.mesh.name = 'TerrainMesh';
  }
}
