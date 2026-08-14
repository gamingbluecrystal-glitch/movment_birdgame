import * as THREE from 'three';
import { EventBus } from '../core/EventBus';

export interface Landmark {
  id: string;
  name: string;
  description: string;
  position: THREE.Vector3;
  radius: number;
  discovered: boolean;
}

export class DiscoveryManager {
  public landmarks: Landmark[] = [];
  private eventBus = EventBus.getInstance();

  constructor() {
    this.initLandmarks();
  }

  private initLandmarks(): void {
    this.landmarks = [
      {
        id: 'ancient_ruins',
        name: 'Ancient Sun Ruins',
        description: 'Forgotten stone arches standing above the tree canopy.',
        position: new THREE.Vector3(120, 22, -140),
        radius: 40,
        discovered: false
      },
      {
        id: 'misty_peak',
        name: 'Mistveil Mountain Peak',
        description: 'The highest pinnacle piercing the sky.',
        position: new THREE.Vector3(-180, 42, -210),
        radius: 45,
        discovered: false
      },
      {
        id: 'hidden_waterfall',
        name: 'Crystal Falls Lake',
        description: 'A serene freshwater basin surrounded by dense pine forest.',
        position: new THREE.Vector3(190, 8, 160),
        radius: 35,
        discovered: false
      },
      {
        id: 'player_nest',
        name: 'Skyward Nest Sanctuary',
        description: 'Your cozy perch above the cliffs. Return here to rest.',
        position: new THREE.Vector3(0, 32, 0),
        radius: 30,
        discovered: true // Discovered by default
      }
    ];
  }

  public update(playerPosition: THREE.Vector3): void {
    for (const landmark of this.landmarks) {
      if (landmark.discovered) continue;

      const dist = playerPosition.distanceTo(landmark.position);
      if (dist <= landmark.radius) {
        landmark.discovered = true;
        this.eventBus.emit('discovery:unlocked', landmark);
        console.log(`Discovered location: ${landmark.name}`);
      }
    }
  }

  public getDiscoveredCount(): number {
    return this.landmarks.filter(l => l.discovered).length;
  }
}
