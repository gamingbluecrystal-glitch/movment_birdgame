import { MotionInputManager } from './MotionInputManager';
import type { MotionInputState } from './GestureDetector';

export class MotionDebugUI {
  private container: HTMLDivElement | null = null;
  private toggleBtn: HTMLButtonElement | null = null;
  private panel: HTMLDivElement | null = null;
  private videoEl: HTMLVideoElement | null = null;
  private canvasEl: HTMLCanvasElement | null = null;
  private statusBadge: HTMLSpanElement | null = null;
  private activeGestureBadge: HTMLSpanElement | null = null;
  private statusText: HTMLDivElement | null = null;

  // Metric displays
  private armSpreadEl: HTMLSpanElement | null = null;
  private wristDistEl: HTMLSpanElement | null = null;
  private shoulderDistEl: HTMLSpanElement | null = null;
  private spreadValEl: HTMLSpanElement | null = null;
  private spreadMeterFill: HTMLDivElement | null = null;

  // Wrist & Flap gesture displays
  private leftWristYEl: HTMLSpanElement | null = null;
  private rightWristYEl: HTMLSpanElement | null = null;
  private wristDiffEl: HTMLSpanElement | null = null;
  private avgWristYEl: HTMLSpanElement | null = null;
  private shoulderYEl: HTMLSpanElement | null = null;
  private flapStateEl: HTMLSpanElement | null = null;
  private lastFlapEl: HTMLSpanElement | null = null;
  private flapCountEl: HTMLSpanElement | null = null;

  // Turn Steering display
  private turnStateEl: HTMLSpanElement | null = null;

  // Pitch Control & Overhead Reset displays
  private pitchStateEl: HTMLSpanElement | null = null;
  private resetStateEl: HTMLSpanElement | null = null;

  // Feet & Jump displays
  private feetYEl: HTMLSpanElement | null = null;
  private jumpStateEl: HTMLSpanElement | null = null;
  private jumpCountEl: HTMLSpanElement | null = null;

  // Calibration Threshold Sliders
  private activationInput: HTMLInputElement | null = null;
  private deactivationInput: HTMLInputElement | null = null;
  private tiltInput: HTMLInputElement | null = null;
  private pitchInput: HTMLInputElement | null = null;
  private jumpInput: HTMLInputElement | null = null;
  private resetHeightInput: HTMLInputElement | null = null;
  private resetSpreadInput: HTMLInputElement | null = null;
  private glideBufferInput: HTMLInputElement | null = null;

  private activationValEl: HTMLSpanElement | null = null;
  private deactivationValEl: HTMLSpanElement | null = null;
  private tiltValEl: HTMLSpanElement | null = null;
  private pitchValEl: HTMLSpanElement | null = null;
  private jumpValEl: HTMLSpanElement | null = null;
  private resetHeightValEl: HTMLSpanElement | null = null;
  private resetSpreadValEl: HTMLSpanElement | null = null;
  private glideBufferValEl: HTMLSpanElement | null = null;

  private calibrateBtn: HTMLButtonElement | null = null;
  private calibrationStatusEl: HTMLSpanElement | null = null;

  private motionManager: MotionInputManager;

  constructor() {
    this.motionManager = MotionInputManager.getInstance();
    this.createUI();

    this.motionManager.setListeners({
      onStateUpdate: (state) => this.updateStateDisplay(state),
      onStatusChange: (status) => this.updateStatusText(status),
      onError: (err) => this.updateStatusText(`Error: ${err.message}`, true),
    });
  }

  private createUI(): void {
    // 1. Create main container widget positioned top-right
    this.container = document.createElement('div');
    this.container.id = 'motion-control-widget';
    this.container.className = 'motion-widget';

    this.container.innerHTML = `
      <div class="motion-header">
        <button id="motion-toggle-btn" class="motion-btn motion-btn-primary">
          📷 Enable Motion Control
        </button>
      </div>

      <div id="motion-debug-panel" class="motion-panel hidden">
        <div class="video-container">
          <video id="motion-video" autoplay playsinline muted width="640" height="480"></video>
          <canvas id="motion-canvas" width="640" height="480"></canvas>
          <div id="motion-status-badge" class="glide-badge glide-off">GLIDE: OFF</div>
        </div>

        <div id="motion-status-msg" class="motion-status">Camera inactive.</div>

        <div class="active-gesture-box" style="margin: 6px 0; padding: 6px 10px; background: rgba(0,0,0,0.6); border-radius: 6px; border: 1px solid rgba(255,255,255,0.15); text-align: center;">
          <span style="font-size: 11px; color: #aaa; text-transform: uppercase; letter-spacing: 0.5px; display: block;">ACTIVE GESTURE</span>
          <strong id="metric-active-gesture" style="font-size: 15px; color: #00e5ff; letter-spacing: 1px;">NONE</strong>
        </div>

        <div class="motion-metrics">
          <div class="metric-row">
            <span>Arm Spread:</span>
            <strong id="metric-arm-spread" style="color: #ff5252;">OFF</strong>
          </div>
          <div class="spread-meter-bg">
            <div id="spread-meter-fill" class="spread-meter-bar" style="width: 0%;"></div>
          </div>

          <div class="metric-row sub-metric">
            <span>Spread Ratio:</span>
            <span id="metric-spread-val">0.00</span>
          </div>

          <div class="metric-row sub-metric">
            <span>Wrist-to-Wrist:</span>
            <span id="metric-wrist-dist">0.00</span>
          </div>
          <div class="metric-row sub-metric">
            <span>Shoulder Width:</span>
            <span id="metric-shoulder-dist">0.00</span>
          </div>

          <div class="flap-debug-box">
            <div class="metric-row sub-metric">
              <span>L / R Wrist Y:</span>
              <span><span id="metric-left-wrist-y">0.00</span> / <span id="metric-right-wrist-y">0.00</span></span>
            </div>
            <div class="metric-row sub-metric">
              <span>Wrist Height Diff:</span>
              <span id="metric-wrist-diff">0.00</span>
            </div>
            <div class="metric-row sub-metric">
              <span>Avg Wrist / Shoulder Y:</span>
              <span><span id="metric-avg-wrist-y">0.00</span> / <span id="metric-shoulder-y">0.00</span></span>
            </div>

            <div class="metric-row" style="margin-top: 4px;">
              <span>Flap Cycle State:</span>
              <span id="metric-flap-state" class="flap-badge flap-idle">IDLE</span>
            </div>
            <div class="metric-row sub-metric">
              <span>Last Flap:</span>
              <span id="metric-last-flap">None</span>
            </div>
            <div class="metric-row flap-count-row">
              <span>FLAP COUNT:</span>
              <strong id="metric-flap-count" class="flap-count-val">0</strong>
            </div>
          </div>

          <div class="turn-debug-box">
            <div class="metric-row">
              <span>Turn Steering:</span>
              <span id="metric-turn-state" class="turn-badge turn-center">CENTER</span>
            </div>
          </div>

          <div class="pitch-debug-box">
            <div class="metric-row">
              <span>Pitch Motion:</span>
              <span id="metric-pitch-state" class="pitch-badge pitch-level">LEVEL ➖</span>
            </div>
            <div class="metric-row" style="margin-top: 2px;">
              <span>Overhead Reset:</span>
              <span id="metric-reset-state" class="reset-badge reset-ready">READY</span>
            </div>
          </div>

          <div class="jump-debug-box">
            <div class="metric-row sub-metric">
              <span>Feet/Legs Y:</span>
              <span id="metric-feet-y">Scanning...</span>
            </div>
            <div class="metric-row">
              <span>Jump Takeoff:</span>
              <span id="metric-jump-state" class="jump-badge jump-grounded">GROUNDED</span>
            </div>
            <div class="metric-row sub-metric">
              <span>Jump Count:</span>
              <span id="metric-jump-count">0</span>
            </div>
          </div>
        </div>

        <div class="motion-controls-group">
          <div class="slider-row">
            <label>Activation Threshold: <span id="act-val">3.00</span></label>
            <input type="range" id="act-slider" min="1.0" max="5.0" step="0.05" value="3.00">
          </div>
          <div class="slider-row">
            <label>Deactivation Threshold: <span id="deact-val">2.50</span></label>
            <input type="range" id="deact-slider" min="0.8" max="4.0" step="0.05" value="2.50">
          </div>
          <div class="slider-row">
            <label>Turn Tilt Threshold: <span id="tilt-val">0.08</span></label>
            <input type="range" id="tilt-slider" min="0.02" max="0.20" step="0.01" value="0.08">
          </div>
          <div class="slider-row">
            <label>Pitch Height Threshold: <span id="pitch-val">0.06</span></label>
            <input type="range" id="pitch-slider" min="0.02" max="0.20" step="0.01" value="0.06">
          </div>
          <div class="slider-row">
            <label>Jump Distance Threshold: <span id="jump-val">0.04</span></label>
            <input type="range" id="jump-slider" min="0.01" max="0.10" step="0.005" value="0.04">
          </div>
          <div class="slider-row">
            <label>Reset Height Threshold: <span id="reset-height-val">0.24</span></label>
            <input type="range" id="reset-height-slider" min="0.10" max="0.50" step="0.01" value="0.24">
          </div>
          <div class="slider-row">
            <label>Reset Max Spread (Narrow): <span id="reset-spread-val">1.40</span></label>
            <input type="range" id="reset-spread-slider" min="0.80" max="2.20" step="0.05" value="1.40">
          </div>
          <div class="slider-row">
            <label>Glide Steering Buffer: <span id="glide-buffer-val">200</span> ms</label>
            <input type="range" id="glide-buffer-slider" min="50" max="1000" step="50" value="200">
          </div>

          <div class="calibration-row">
            <button id="motion-calibrate-btn" class="motion-btn motion-btn-secondary">
              🎯 Calibrate Rest Pose
            </button>
            <span id="calibration-status" class="cal-status">Not Calibrated</span>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(this.container);

    // Bind DOM elements
    this.toggleBtn = document.getElementById('motion-toggle-btn') as HTMLButtonElement;
    this.panel = document.getElementById('motion-debug-panel') as HTMLDivElement;
    this.videoEl = document.getElementById('motion-video') as HTMLVideoElement;
    this.canvasEl = document.getElementById('motion-canvas') as HTMLCanvasElement;
    this.statusBadge = document.getElementById('motion-status-badge') as HTMLSpanElement;
    this.activeGestureBadge = document.getElementById('metric-active-gesture') as HTMLSpanElement;
    this.statusText = document.getElementById('motion-status-msg') as HTMLDivElement;

    this.armSpreadEl = document.getElementById('metric-arm-spread') as HTMLSpanElement;
    this.wristDistEl = document.getElementById('metric-wrist-dist') as HTMLSpanElement;
    this.shoulderDistEl = document.getElementById('metric-shoulder-dist') as HTMLSpanElement;
    this.spreadValEl = document.getElementById('metric-spread-val') as HTMLSpanElement;
    this.spreadMeterFill = document.getElementById('spread-meter-fill') as HTMLDivElement;

    this.leftWristYEl = document.getElementById('metric-left-wrist-y') as HTMLSpanElement;
    this.rightWristYEl = document.getElementById('metric-right-wrist-y') as HTMLSpanElement;
    this.wristDiffEl = document.getElementById('metric-wrist-diff') as HTMLSpanElement;
    this.avgWristYEl = document.getElementById('metric-avg-wrist-y') as HTMLSpanElement;
    this.shoulderYEl = document.getElementById('metric-shoulder-y') as HTMLSpanElement;
    this.flapStateEl = document.getElementById('metric-flap-state') as HTMLSpanElement;
    this.lastFlapEl = document.getElementById('metric-last-flap') as HTMLSpanElement;
    this.flapCountEl = document.getElementById('metric-flap-count') as HTMLSpanElement;

    this.turnStateEl = document.getElementById('metric-turn-state') as HTMLSpanElement;
    this.pitchStateEl = document.getElementById('metric-pitch-state') as HTMLSpanElement;
    this.resetStateEl = document.getElementById('metric-reset-state') as HTMLSpanElement;

    this.feetYEl = document.getElementById('metric-feet-y') as HTMLSpanElement;
    this.jumpStateEl = document.getElementById('metric-jump-state') as HTMLSpanElement;
    this.jumpCountEl = document.getElementById('metric-jump-count') as HTMLSpanElement;

    this.activationInput = document.getElementById('act-slider') as HTMLInputElement;
    this.deactivationInput = document.getElementById('deact-slider') as HTMLInputElement;
    this.tiltInput = document.getElementById('tilt-slider') as HTMLInputElement;
    this.pitchInput = document.getElementById('pitch-slider') as HTMLInputElement;
    this.jumpInput = document.getElementById('jump-slider') as HTMLInputElement;
    this.resetHeightInput = document.getElementById('reset-height-slider') as HTMLInputElement;
    this.resetSpreadInput = document.getElementById('reset-spread-slider') as HTMLInputElement;
    this.glideBufferInput = document.getElementById('glide-buffer-slider') as HTMLInputElement;

    this.activationValEl = document.getElementById('act-val') as HTMLSpanElement;
    this.deactivationValEl = document.getElementById('deact-val') as HTMLSpanElement;
    this.tiltValEl = document.getElementById('tilt-val') as HTMLSpanElement;
    this.pitchValEl = document.getElementById('pitch-val') as HTMLSpanElement;
    this.jumpValEl = document.getElementById('jump-val') as HTMLSpanElement;
    this.resetHeightValEl = document.getElementById('reset-height-val') as HTMLSpanElement;
    this.resetSpreadValEl = document.getElementById('reset-spread-val') as HTMLSpanElement;
    this.glideBufferValEl = document.getElementById('glide-buffer-val') as HTMLSpanElement;

    this.calibrateBtn = document.getElementById('motion-calibrate-btn') as HTMLButtonElement;
    this.calibrationStatusEl = document.getElementById('calibration-status') as HTMLSpanElement;

    this.motionManager.setElements(this.videoEl, this.canvasEl);

    // Event listeners
    this.toggleBtn.addEventListener('click', () => this.handleToggle());
    this.calibrateBtn.addEventListener('click', () => this.handleCalibrate());

    this.activationInput.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      this.activationValEl!.textContent = val.toFixed(2);
      this.motionManager.updateConfig({ activationThreshold: val });
    });

    this.deactivationInput.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      this.deactivationValEl!.textContent = val.toFixed(2);
      this.motionManager.updateConfig({ deactivationThreshold: val });
    });

    this.tiltInput.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      this.tiltValEl!.textContent = val.toFixed(2);
      this.motionManager.updateConfig({ minTiltThreshold: val });
    });

    this.pitchInput.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      this.pitchValEl!.textContent = val.toFixed(2);
      this.motionManager.updateConfig({ pitchThreshold: val });
    });

    this.jumpInput.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      this.jumpValEl!.textContent = val.toFixed(3);
      this.motionManager.updateConfig({ minJumpDistance: val });
    });

    this.resetHeightInput.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      this.resetHeightValEl!.textContent = val.toFixed(2);
      this.motionManager.updateConfig({ overheadResetThreshold: val });
    });

    this.resetSpreadInput.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      this.resetSpreadValEl!.textContent = val.toFixed(2);
      this.motionManager.updateConfig({ resetSpreadThreshold: val });
    });

    this.glideBufferInput.addEventListener('input', (e) => {
      const val = parseFloat((e.target as HTMLInputElement).value);
      this.glideBufferValEl!.textContent = val.toFixed(0);
      this.motionManager.updateConfig({ glideSteerBufferMs: val });
    });
  }

  private async handleToggle(): Promise<void> {
    if (this.motionManager.active) {
      this.motionManager.disable();
      this.toggleBtn!.textContent = '📷 Enable Motion Control';
      this.toggleBtn!.classList.remove('active');
      this.panel!.classList.add('hidden');
    } else {
      this.toggleBtn!.textContent = '⏳ Starting Camera...';
      this.toggleBtn!.disabled = true;
      try {
        await this.motionManager.enable();
        this.toggleBtn!.textContent = '❌ Disable Motion Control';
        this.toggleBtn!.classList.add('active');
        this.panel!.classList.remove('hidden');
      } catch (err) {
        this.toggleBtn!.textContent = '📷 Enable Motion Control';
      } finally {
        this.toggleBtn!.disabled = false;
      }
    }
  }

  private handleCalibrate(): void {
    if (this.motionManager.active) {
      this.motionManager.calibrateRestPose();
      this.calibrationStatusEl!.textContent = 'Calibrated ✓';
      this.calibrationStatusEl!.style.color = '#00e676';
    }
  }

  private formatTime(timestamp: number): string {
    if (!timestamp || timestamp === 0) return 'None';
    const d = new Date(timestamp);
    const hrs = d.getHours().toString().padStart(2, '0');
    const mins = d.getMinutes().toString().padStart(2, '0');
    const secs = d.getSeconds().toString().padStart(2, '0');
    const ms = d.getMilliseconds().toString().padStart(3, '0');
    return `${hrs}:${mins}:${secs}.${ms}`;
  }

  private updateStateDisplay(state: MotionInputState): void {
    // 1. Active Gesture Badge
    if (this.activeGestureBadge) {
      this.activeGestureBadge.textContent = state.activeGesture;
      switch (state.activeGesture) {
        case 'RESET':
          this.activeGestureBadge.style.color = '#ff1744';
          break;
        case 'TAKEOFF':
          this.activeGestureBadge.style.color = '#ffea00';
          break;
        case 'TURN LEFT':
        case 'TURN RIGHT':
          this.activeGestureBadge.style.color = '#00e5ff';
          break;
        case 'FLAP':
          this.activeGestureBadge.style.color = '#00e676';
          break;
        case 'GLIDE UP':
        case 'GLIDE DOWN':
          this.activeGestureBadge.style.color = '#e040fb';
          break;
        case 'GLIDE':
          this.activeGestureBadge.style.color = '#00b0ff';
          break;
        default:
          this.activeGestureBadge.style.color = '#aaa';
      }
    }

    // 2. GLIDE Badge & Arm Spread Indicator
    if (state.glide) {
      this.statusBadge!.textContent = 'GLIDE: ON 🦅';
      this.statusBadge!.className = 'glide-badge glide-on';
      this.armSpreadEl!.textContent = 'ON 🦅';
      this.armSpreadEl!.style.color = '#00e676';
    } else {
      this.statusBadge!.textContent = 'GLIDE: OFF';
      this.statusBadge!.className = 'glide-badge glide-off';
      this.armSpreadEl!.textContent = 'OFF';
      this.armSpreadEl!.style.color = '#ff5252';
    }

    // 3. Spread Metrics
    this.spreadValEl!.textContent = state.smoothSpread.toFixed(2);
    this.wristDistEl!.textContent = state.wristDist.toFixed(2);
    this.shoulderDistEl!.textContent = state.shoulderDist.toFixed(2);

    const meterPct = Math.min(100, Math.max(0, ((state.smoothSpread - 0.6) / 2.4) * 100));
    this.spreadMeterFill!.style.width = `${meterPct}%`;

    if (state.glide) {
      this.spreadMeterFill!.style.background = 'linear-gradient(90deg, #00e676, #00b0ff)';
    } else {
      this.spreadMeterFill!.style.background = 'linear-gradient(90deg, #ff9100, #ff1744)';
    }

    // 4. Wrist & Flap Gesture Metrics
    this.leftWristYEl!.textContent = state.leftWristY.toFixed(2);
    this.rightWristYEl!.textContent = state.rightWristY.toFixed(2);
    this.wristDiffEl!.textContent = Math.abs(state.wristTilt).toFixed(2);
    this.avgWristYEl!.textContent = state.averageWristY.toFixed(2);
    this.shoulderYEl!.textContent = state.shoulderY.toFixed(2);

    this.flapStateEl!.textContent = state.flapState;
    switch (state.flapState) {
      case 'IDLE':
        this.flapStateEl!.className = 'flap-badge flap-idle';
        break;
      case 'MOVING UP':
        this.flapStateEl!.className = 'flap-badge flap-moving-up';
        break;
      case 'MOVING DOWN':
        this.flapStateEl!.className = 'flap-badge flap-moving-down';
        break;
      case 'FLAP!':
        this.flapStateEl!.className = 'flap-badge flap-active';
        break;
    }

    this.lastFlapEl!.textContent = this.formatTime(state.lastFlapTimestamp);
    this.flapCountEl!.textContent = state.flapCount.toString();

    // 5. Turn Steering Metrics
    if (state.turnState === 'LEFT') {
      this.turnStateEl!.textContent = `TURN LEFT ◄ (${state.turn.toFixed(2)})`;
      this.turnStateEl!.className = 'turn-badge turn-left';
    } else if (state.turnState === 'RIGHT') {
      this.turnStateEl!.textContent = `TURN RIGHT ► (${state.turn.toFixed(2)})`;
      this.turnStateEl!.className = 'turn-badge turn-right';
    } else {
      this.turnStateEl!.textContent = 'CENTER';
      this.turnStateEl!.className = 'turn-badge turn-center';
    }

    // 6. Pitch Control Metrics
    if (state.pitchState === 'GLIDE UP') {
      this.pitchStateEl!.textContent = `GLIDE UP 🔺 (${state.pitch.toFixed(2)})`;
      this.pitchStateEl!.className = 'pitch-badge pitch-up';
    } else if (state.pitchState === 'GLIDE DOWN') {
      this.pitchStateEl!.textContent = `GLIDE DOWN 🔻 (${state.pitch.toFixed(2)})`;
      this.pitchStateEl!.className = 'pitch-badge pitch-down';
    } else {
      this.pitchStateEl!.textContent = 'LEVEL ➖';
      this.pitchStateEl!.className = 'pitch-badge pitch-level';
    }

    // 7. Hands Overhead Reset Metrics
    if (state.resetState === 'RESET!') {
      this.resetStateEl!.textContent = 'RESET RESTART! 🔄';
      this.resetStateEl!.className = 'reset-badge reset-active';
    } else {
      this.resetStateEl!.textContent = 'READY';
      this.resetStateEl!.className = 'reset-badge reset-ready';
    }

    // 8. Feet & Jump Takeoff Metrics
    this.feetYEl!.textContent = state.feetY > 0 ? state.feetY.toFixed(3) : 'Scanning...';
    this.jumpStateEl!.textContent = state.jumpState;
    if (state.jumpState === 'TAKEOFF!') {
      this.jumpStateEl!.className = 'jump-badge jump-takeoff';
    } else if (state.jumpState === 'JUMPING!') {
      this.jumpStateEl!.className = 'jump-badge jump-jumping';
    } else {
      this.jumpStateEl!.className = 'jump-badge jump-grounded';
    }
    this.jumpCountEl!.textContent = state.jumpCount.toString();
  }

  private updateStatusText(msg: string, isError: boolean = false): void {
    if (this.statusText) {
      this.statusText.textContent = msg;
      this.statusText.style.color = isError ? '#ff5252' : '#b0bec5';
    }
  }
}
