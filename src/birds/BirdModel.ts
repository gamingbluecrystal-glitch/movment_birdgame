import * as THREE from 'three';

export interface BirdColors {
  body: number;
  wings: number;
  belly: number;
  beak: number;
  eyes: number;
}

export const DEFAULT_BIRD_COLORS: BirdColors = {
  body: 0x2b4c7e,     // Deep sapphire blue
  wings: 0x1d3557,    // Dark midnight blue
  belly: 0xf1faee,    // Soft white
  beak: 0xffb703,     // Warm amber yellow
  eyes: 0x111111      // Glossy obsidian
};

export class BirdModel {
  public mesh: THREE.Group;
  public bodyMesh: THREE.Mesh;
  public leftWing: THREE.Group;
  public rightWing: THREE.Group;
  public tailMesh: THREE.Mesh;
  public headGroup: THREE.Group;

  private leftWingMesh: THREE.Mesh;
  private rightWingMesh: THREE.Mesh;

  constructor(colors: BirdColors = DEFAULT_BIRD_COLORS) {
    this.mesh = new THREE.Group();
    this.mesh.name = 'BirdModel';

    // Materials
    const bodyMat = new THREE.MeshStandardMaterial({
      color: colors.body,
      roughness: 0.4,
      metalness: 0.1,
      flatShading: true
    });

    const wingMat = new THREE.MeshStandardMaterial({
      color: colors.wings,
      roughness: 0.5,
      metalness: 0.1,
      flatShading: true
    });

    const bellyMat = new THREE.MeshStandardMaterial({
      color: colors.belly,
      roughness: 0.6,
      metalness: 0.0,
      flatShading: true
    });

    const beakMat = new THREE.MeshStandardMaterial({
      color: colors.beak,
      roughness: 0.2,
      metalness: 0.2,
    });

    const eyeMat = new THREE.MeshStandardMaterial({
      color: colors.eyes,
      roughness: 0.1,
      metalness: 0.9,
    });

    // 1. Torso / Main Body
    const bodyGeo = new THREE.ConeGeometry(0.5, 2.2, 8);
    bodyGeo.rotateX(Math.PI / 2);
    this.bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    this.bodyMesh.castShadow = true;
    this.bodyMesh.receiveShadow = true;
    this.mesh.add(this.bodyMesh);

    // Belly patch
    const bellyGeo = new THREE.ConeGeometry(0.48, 1.6, 8);
    bellyGeo.rotateX(Math.PI / 2);
    const bellyMesh = new THREE.Mesh(bellyGeo, bellyMat);
    bellyMesh.position.set(0, -0.1, 0.1);
    this.mesh.add(bellyMesh);

    // 2. Head & Beak Group
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.2, -1.0);

    const headGeo = new THREE.SphereGeometry(0.38, 8, 8);
    const headMesh = new THREE.Mesh(headGeo, bodyMat);
    headMesh.castShadow = true;
    this.headGroup.add(headMesh);

    // Beak
    const beakGeo = new THREE.ConeGeometry(0.12, 0.45, 6);
    beakGeo.rotateX(-Math.PI / 2);
    const beakMesh = new THREE.Mesh(beakGeo, beakMat);
    beakMesh.position.set(0, -0.05, -0.4);
    beakMesh.castShadow = true;
    this.headGroup.add(beakMesh);

    // Eyes
    const eyeGeo = new THREE.SphereGeometry(0.07, 6, 6);
    const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
    leftEye.position.set(-0.25, 0.1, -0.15);
    const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
    rightEye.position.set(0.25, 0.1, -0.15);
    this.headGroup.add(leftEye);
    this.headGroup.add(rightEye);

    this.mesh.add(this.headGroup);

    // 3. Left Wing
    this.leftWing = new THREE.Group();
    this.leftWing.position.set(-0.4, 0.1, -0.1);

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.lineTo(-1.8, -0.2);
    wingShape.lineTo(-1.5, 0.5);
    wingShape.lineTo(-0.2, 0.6);
    wingShape.closePath();

    const extrudeSettings = { depth: 0.05, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: 0.02, bevelThickness: 0.02 };
    const wingGeo = new THREE.ExtrudeGeometry(wingShape, extrudeSettings);
    wingGeo.rotateX(Math.PI / 2);

    this.leftWingMesh = new THREE.Mesh(wingGeo, wingMat);
    this.leftWingMesh.castShadow = true;
    this.leftWing.add(this.leftWingMesh);
    this.mesh.add(this.leftWing);

    // 4. Right Wing
    this.rightWing = new THREE.Group();
    this.rightWing.position.set(0.4, 0.1, -0.1);

    const rightWingGeo = wingGeo.clone();
    rightWingGeo.scale(-1, 1, 1);

    this.rightWingMesh = new THREE.Mesh(rightWingGeo, wingMat);
    this.rightWingMesh.castShadow = true;
    this.rightWing.add(this.rightWingMesh);
    this.mesh.add(this.rightWing);

    // 5. Tail Feathers
    const tailShape = new THREE.Shape();
    tailShape.moveTo(-0.15, 0);
    tailShape.lineTo(-0.45, 0.8);
    tailShape.lineTo(0.45, 0.8);
    tailShape.lineTo(0.15, 0);
    tailShape.closePath();

    const tailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.03, bevelEnabled: false });
    tailGeo.rotateX(Math.PI / 2);
    this.tailMesh = new THREE.Mesh(tailGeo, wingMat);
    this.tailMesh.position.set(0, 0.05, 0.9);
    this.tailMesh.castShadow = true;
    this.mesh.add(this.tailMesh);

    // 6. Bird Legs & Feet
    const legGeo = new THREE.CylinderGeometry(0.04, 0.04, 0.45, 6);
    const legMat = new THREE.MeshStandardMaterial({ color: colors.beak, roughness: 0.5 });

    const leftLeg = new THREE.Mesh(legGeo, legMat);
    leftLeg.position.set(-0.18, -0.4, 0.1);
    leftLeg.castShadow = true;

    const rightLeg = new THREE.Mesh(legGeo, legMat);
    rightLeg.position.set(0.18, -0.4, 0.1);
    rightLeg.castShadow = true;

    // Feet toes
    const toeGeo = new THREE.BoxGeometry(0.1, 0.04, 0.25);
    const leftFoot = new THREE.Mesh(toeGeo, legMat);
    leftFoot.position.set(-0.18, -0.6, -0.05);

    const rightFoot = new THREE.Mesh(toeGeo, legMat);
    rightFoot.position.set(0.18, -0.6, -0.05);

    this.mesh.add(leftLeg);
    this.mesh.add(rightLeg);
    this.mesh.add(leftFoot);
    this.mesh.add(rightFoot);

    // Scale bird to realistic proportion
    this.mesh.scale.set(1.2, 1.2, 1.2);
  }

  public setWingFlapAngle(angle: number): void {
    this.leftWing.rotation.z = angle;
    this.rightWing.rotation.z = -angle;
    this.leftWing.rotation.y = 0;
    this.rightWing.rotation.y = 0;
  }

  public setFoldedWings(isGrounded: boolean): void {
    if (isGrounded) {
      // Rotate 90 degrees horizontally at the shoulder point touching the body
      this.leftWing.position.set(-0.4, 0.1, -0.1);
      this.rightWing.position.set(0.4, 0.1, -0.1);

      this.leftWing.rotation.set(0, Math.PI / 2, 0);
      this.rightWing.rotation.set(0, -Math.PI / 2, 0);
    } else {
      this.leftWing.position.set(-0.4, 0.1, -0.1);
      this.rightWing.position.set(0.4, 0.1, -0.1);

      this.leftWing.rotation.set(0, 0, 0);
      this.rightWing.rotation.set(0, 0, 0);
    }
  }

  public setTailAngle(pitch: number): void {
    this.tailMesh.rotation.x = pitch;
  }
}
