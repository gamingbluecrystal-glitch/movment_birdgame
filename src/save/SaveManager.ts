import { FlightController } from '../flight/FlightController';
import { DiscoveryManager } from '../discovery/DiscoveryManager';
import { CollectiblesManager } from '../collectibles/CollectiblesManager';
import { Heightmap } from '../terrain/Heightmap';

export interface SaveData {
  playerPosition: { x: number; y: number; z: number };
  discoveredLandmarks: string[];
  collectedFeathers: number;
  lastSavedAt: number;
}

export class SaveManager {
  private static STORAGE_KEY = 'skyward_wings_save_v1';

  public static save(flight: FlightController, discovery: DiscoveryManager, collectibles: CollectiblesManager): void {
    try {
      const data: SaveData = {
        playerPosition: {
          x: flight.position.x,
          y: flight.position.y,
          z: flight.position.z
        },
        discoveredLandmarks: discovery.landmarks.filter(l => l.discovered).map(l => l.id),
        collectedFeathers: collectibles.totalCollected,
        lastSavedAt: Date.now()
      };

      localStorage.setItem(SaveManager.STORAGE_KEY, JSON.stringify(data));
      console.log('Game state saved to localStorage.');
    } catch (e) {
      console.warn('Could not save game data to localStorage:', e);
    }
  }

  public static load(flight: FlightController, discovery: DiscoveryManager, collectibles: CollectiblesManager, heightmap?: Heightmap): boolean {
    try {
      const json = localStorage.getItem(SaveManager.STORAGE_KEY);
      if (!json) return false;

      const data: SaveData = JSON.parse(json);

      if (data.playerPosition) {
        flight.resetPosition(data.playerPosition.x, data.playerPosition.y, data.playerPosition.z, heightmap);
      }

      if (data.discoveredLandmarks && Array.isArray(data.discoveredLandmarks)) {
        discovery.landmarks.forEach(l => {
          if (data.discoveredLandmarks.includes(l.id)) {
            l.discovered = true;
          }
        });
      }

      if (typeof data.collectedFeathers === 'number') {
        collectibles.totalCollected = data.collectedFeathers;
      }

      console.log('Loaded save data successfully.');
      return true;
    } catch (e) {
      console.warn('Error reading save data:', e);
      return false;
    }
  }
}
