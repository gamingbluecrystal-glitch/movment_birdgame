import * as THREE from 'three';
import { FlightController } from '../flight/FlightController';

export interface WindZone {
  position: THREE.Vector3;
  radius: number;
  direction: THREE.Vector3;
  strength: number;
}

export class WindSystem {
  public globalWind: THREE.Vector3 = new THREE.Vector3(2.5, 0, 1.2); // Base global breeze
  public windZones: WindZone[] = [];

  public addWindZone(zone: WindZone): void {
    this.windZones.push(zone);
  }

  public update(flightController: FlightController, _delta: number): void {
    const birdPos = flightController.position;

    // Total wind starts with global wind
    const totalWind = this.globalWind.clone();

    // Sum local wind zone forces
    for (const zone of this.windZones) {
      const dist = birdPos.distanceTo(zone.position);
      if (dist < zone.radius) {
        const factor = 1.0 - (dist / zone.radius);
        totalWind.addScaledVector(zone.direction, zone.strength * factor);
      }
    }

    flightController.externalWindVector.copy(totalWind);
  }
}
