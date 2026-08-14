import './style.css';
import { Engine } from './core/Engine';
import { Heightmap } from './terrain/Heightmap';
import { WorldChunkManager } from './world/WorldChunkManager';
import { Water } from './environment/Water';
import { BirdModel } from './birds/BirdModel';
import { FlightController } from './flight/FlightController';
import { CameraController } from './camera/CameraController';
import { BirdAnimationController } from './birds/BirdAnimation';
import { WindSystem } from './weather/WindSystem';
import { DayNightCycle } from './weather/DayNightCycle';
import { WeatherSystem } from './weather/WeatherSystem';
import { DiscoveryManager } from './discovery/DiscoveryManager';
import { CollectiblesManager } from './collectibles/CollectiblesManager';
import { AudioManager } from './audio/AudioManager';
import { HUD } from './ui/HUD';
import { SaveManager } from './save/SaveManager';
import { InputManager } from './core/InputManager';
import { MotionDebugUI } from './motion/MotionDebugUI';
import * as THREE from 'three';

// 1. Initialize Canvas & Engine
const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const uiContainer = document.getElementById('ui-container') as HTMLElement;

if (!canvas || !uiContainer) {
  throw new Error('Required DOM elements canvas or ui-container not found.');
}

const engine = new Engine(canvas);
const inputManager = InputManager.getInstance();

// 2. Setup Compact Terrain & World Chunk Manager (Smaller Map)
const heightmap = new Heightmap({ seed: 1337, scale: 180, maxHeight: 42 });
const worldChunkManager = new WorldChunkManager(engine.scene, heightmap, 100);

// 3. Setup Ocean Water Plane
const water = new Water(600, 1.8);
engine.scene.add(water.mesh);

// 4. Setup Player Bird & Aerodynamic Flight Model
const playerBirdModel = new BirdModel();
engine.scene.add(playerBirdModel.mesh);

const flightController = new FlightController(playerBirdModel);
flightController.resetPositionOnGround(heightmap);

// 5. Setup Camera Controller
const cameraController = new CameraController(engine.camera, playerBirdModel.mesh);

// 6. Setup Animation Controller
const animationController = new BirdAnimationController(playerBirdModel, flightController);

// 7. Setup Environmental Systems (Wind)
const windSystem = new WindSystem();

// 9. Setup Day/Night Cycle & Weather
const sunLight = engine.scene.children.find(c => c instanceof THREE.DirectionalLight) as THREE.DirectionalLight;
const ambientLight = engine.scene.children.find(c => c instanceof THREE.AmbientLight) as THREE.AmbientLight;
const hemiLight = engine.scene.children.find(c => c instanceof THREE.HemisphereLight) as THREE.HemisphereLight;

const dayNightCycle = new DayNightCycle(engine.scene, sunLight, ambientLight, hemiLight);
const weatherSystem = new WeatherSystem(engine.scene);

// 10. Setup Discoveries, Collectibles, Audio, HUD & Motion Controls
const discoveryManager = new DiscoveryManager();
const collectiblesManager = new CollectiblesManager(engine.scene);
const audioManager = new AudioManager();
const hud = new HUD();
new MotionDebugUI();

// Load previous save data if present
SaveManager.load(flightController, discoveryManager, collectiblesManager, heightmap);

// Play wing flap audio trigger
const originalTriggerFlap = flightController.triggerFlap.bind(flightController);
flightController.triggerFlap = () => {
  originalTriggerFlap();
  audioManager.playFlapSound();
};

// 11. Main Engine Update Loop
let saveTimer = 0;

engine.addUpdateCallback((delta, elapsed) => {
  // Update flight physics with heightmap collision check & camera
  flightController.update(delta, heightmap);
  cameraController.update(delta);
  animationController.update(delta);

  // Update world chunks streaming around player
  worldChunkManager.update(flightController.position);

  // Update ocean waves
  water.update(elapsed);

  // Update weather & wind forces
  windSystem.update(flightController, delta);
  dayNightCycle.update(delta);
  weatherSystem.update(flightController.position, delta);

  // Update gameplay systems (discoveries & collectibles)
  discoveryManager.update(flightController.position);
  collectiblesManager.update(flightController.position, elapsed, delta);

  // Update audio synth parameters
  audioManager.updateWindSound(flightController.speed, flightController.config.maxSpeed);

  // Update HUD elements
  hud.update(flightController, heightmap);

  // Clear single-frame input states at end of frame
  inputManager.update();

  // Auto-save progress every 15 seconds
  saveTimer += delta;
  if (saveTimer >= 15.0) {
    saveTimer = 0;
    SaveManager.save(flightController, discoveryManager, collectiblesManager);
  }
});

// Start Engine
engine.start();

console.log('Skyward Wings 3D Open-World Bird Exploration Engine fully initialized.');
