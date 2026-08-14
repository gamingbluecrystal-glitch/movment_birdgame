import * as THREE from 'three';

export class DayNightCycle {
  public scene: THREE.Scene;
  public sunLight: THREE.DirectionalLight;
  public ambientLight: THREE.AmbientLight;
  public hemiLight: THREE.HemisphereLight;

  public dayDurationSeconds: number = 300;
  public timeOfDay: number = 0.5; // Locked at noon (bright permanent daylight)

  constructor(scene: THREE.Scene, sunLight: THREE.DirectionalLight, ambientLight: THREE.AmbientLight, hemiLight: THREE.HemisphereLight) {
    this.scene = scene;
    this.sunLight = sunLight;
    this.ambientLight = ambientLight;
    this.hemiLight = hemiLight;
  }

  public update(_delta: number): void {
    // Permanent bright daytime (night time removed)
    this.timeOfDay = 0.5; // High noon sun

    const sunX = 100;
    const sunY = 480;
    const sunZ = 100;

    this.sunLight.position.set(sunX, sunY, sunZ);

    const skyColor = new THREE.Color();
    skyColor.setHSL(0.58, 0.65, 0.68); // Bright azure sky

    this.sunLight.intensity = 1.5;
    this.ambientLight.intensity = 0.65;

    this.scene.background = skyColor;
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(skyColor);
    }
  }
}
