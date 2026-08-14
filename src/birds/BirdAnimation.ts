import { BirdModel } from './BirdModel';
import { FlightController } from '../flight/FlightController';

export const BirdState = {
  Flying: 'Flying',
  FastFlying: 'FastFlying',
  Gliding: 'Gliding',
  Diving: 'Diving',
  Landing: 'Landing',
  Takeoff: 'Takeoff',
  Grounded: 'Grounded'
} as const;

export type BirdState = typeof BirdState[keyof typeof BirdState];

export class BirdAnimationController {
  private birdModel: BirdModel;
  private flightController: FlightController;
  public currentState: BirdState = BirdState.Flying;

  constructor(birdModel: BirdModel, flightController: FlightController) {
    this.birdModel = birdModel;
    this.flightController = flightController;
  }

  public update(_delta: number): void {
    const flight = this.flightController;

    // Determine current state based on flight parameters
    if (flight.isGrounded) {
      this.currentState = BirdState.Grounded;
    } else if (flight.isGliding) {
      this.currentState = BirdState.Gliding;
    } else if (flight.speed > 28.0) {
      this.currentState = BirdState.Diving;
    } else if (flight.speed > 20.0) {
      this.currentState = BirdState.FastFlying;
    } else {
      this.currentState = BirdState.Flying;
    }

    // Apply fine-tuned pose tweaks per state
    switch (this.currentState) {
      case BirdState.Diving:
        // Fold wings slightly backward in dive
        this.birdModel.leftWing.rotation.y = -0.3;
        this.birdModel.rightWing.rotation.y = 0.3;
        break;
      case BirdState.Gliding:
        // Flat V-dihedral wings
        this.birdModel.leftWing.rotation.y = 0;
        this.birdModel.rightWing.rotation.y = 0;
        break;
      default:
        this.birdModel.leftWing.rotation.y = 0;
        this.birdModel.rightWing.rotation.y = 0;
        break;
    }
  }
}
