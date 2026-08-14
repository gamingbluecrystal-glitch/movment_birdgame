import { FilesetResolver, PoseLandmarker } from '@mediapipe/tasks-vision';
import type { Landmark } from './GestureDetector';

export interface PoseTrackerCallbacks {
  onPoseDetected?: (landmarks: Landmark[]) => void;
  onError?: (error: Error) => void;
  onStatusChange?: (status: string) => void;
}

export class PoseTracker {
  private poseLandmarker: PoseLandmarker | null = null;
  private videoElement: HTMLVideoElement | null = null;
  private canvasElement: HTMLCanvasElement | null = null;
  private canvasCtx: CanvasRenderingContext2D | null = null;
  private mediaStream: MediaStream | null = null;
  private animationFrameId: number | null = null;
  private isRunning: boolean = false;
  private callbacks: PoseTrackerCallbacks = {};

  constructor(callbacks: PoseTrackerCallbacks = {}) {
    this.callbacks = callbacks;
  }

  public async initialize(): Promise<void> {
    this.notifyStatus('Loading MediaPipe Pose model...');
    try {
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
      );

      this.poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      this.notifyStatus('MediaPipe Pose model ready.');
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to initialize MediaPipe Pose.');
      this.notifyError(error);
      throw error;
    }
  }

  public setElements(video: HTMLVideoElement, canvas: HTMLCanvasElement): void {
    this.videoElement = video;
    this.canvasElement = canvas;
    this.canvasCtx = canvas.getContext('2d');
  }

  public async startCamera(): Promise<void> {
    if (this.isRunning) return;

    if (!this.poseLandmarker) {
      await this.initialize();
    }

    if (!this.videoElement) {
      throw new Error('Video element not set in PoseTracker.');
    }

    this.notifyStatus('Requesting camera access...');
    try {
      this.mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 640 },
          height: { ideal: 480 },
          facingMode: 'user',
        },
        audio: false,
      });

      const video = this.videoElement;
      video.autoplay = true;
      video.playsInline = true;
      video.muted = true;
      video.srcObject = this.mediaStream;

      // Wait for video metadata/data to be loaded so readyState & videoWidth are valid
      await new Promise<void>((resolve) => {
        if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
          resolve();
        } else {
          const onLoaded = () => {
            video.removeEventListener('loadeddata', onLoaded);
            video.removeEventListener('loadedmetadata', onLoaded);
            resolve();
          };
          video.addEventListener('loadeddata', onLoaded);
          video.addEventListener('loadedmetadata', onLoaded);
          setTimeout(resolve, 1500); // 1.5s timeout safety fallback
        }
      });

      try {
        await video.play();
      } catch (playErr) {
        console.warn('Video play deferred:', playErr);
      }

      this.isRunning = true;
      this.notifyStatus('Webcam active.');
      this.renderLoop();
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Camera access denied or unplayable.');
      this.notifyError(error);
      throw error;
    }
  }

  public stopCamera(): void {
    this.isRunning = false;
    if (this.animationFrameId !== null) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    if (this.mediaStream) {
      this.mediaStream.getTracks().forEach(track => track.stop());
      this.mediaStream = null;
    }

    if (this.videoElement) {
      this.videoElement.srcObject = null;
    }

    if (this.canvasCtx && this.canvasElement) {
      this.canvasCtx.clearRect(0, 0, this.canvasElement.width, this.canvasElement.height);
    }

    this.notifyStatus('Webcam stopped.');
  }

  private renderLoop = (): void => {
    if (!this.isRunning || !this.videoElement || !this.poseLandmarker) return;

    const video = this.videoElement;
    if (video.paused && this.mediaStream) {
      video.play().catch(() => {});
    }

    if (video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
      const startTimeMs = performance.now();
      const results = this.poseLandmarker.detectForVideo(video, startTimeMs);

      let landmarks: Landmark[] = [];

      if (results.landmarks && results.landmarks.length > 0) {
        landmarks = results.landmarks[0] as Landmark[];
        if (this.callbacks.onPoseDetected) {
          this.callbacks.onPoseDetected(landmarks);
        }
      } else {
        if (this.callbacks.onPoseDetected) {
          this.callbacks.onPoseDetected([]);
        }
      }

      this.drawSkeleton(landmarks);
    }

    this.animationFrameId = requestAnimationFrame(this.renderLoop);
  };

  private drawSkeleton(landmarks: Landmark[]): void {
    if (!this.canvasCtx || !this.canvasElement || !this.videoElement) return;

    const ctx = this.canvasCtx;
    const canvas = this.canvasElement;
    const video = this.videoElement;

    // Dynamically match internal canvas resolution to video stream resolution
    const targetWidth = video.videoWidth > 0 ? video.videoWidth : canvas.clientWidth || 280;
    const targetHeight = video.videoHeight > 0 ? video.videoHeight : canvas.clientHeight || 210;

    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
    }

    const width = canvas.width;
    const height = canvas.height;

    // CRITICAL: Always clear previous frame drawings to prevent point accumulation
    ctx.clearRect(0, 0, width, height);

    if (!landmarks || landmarks.length === 0) {
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
      ctx.font = '13px Outfit, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      // Note: canvas is mirrored via CSS scaleX(-1), so flip text horizontally so it renders readable
      ctx.scale(-1, 1);
      ctx.fillText('📷 Webcam Active — Stand in Camera View', -width / 2, height / 2);
      ctx.restore();
      return;
    }

    ctx.save();

    // Draw key pose connections for arms, torso, legs & feet
    const CONNECTIONS = [
      [11, 12], // Shoulders
      [11, 13], [13, 15], // Left arm (Shoulder -> Elbow -> Wrist)
      [12, 14], [14, 16], // Right arm (Shoulder -> Elbow -> Wrist)
      [11, 23], [12, 24], [23, 24], // Torso
      [23, 25], [25, 27], // Left Leg (Hip -> Knee -> Ankle)
      [24, 26], [26, 28], // Right Leg (Hip -> Knee -> Ankle)
      [27, 29], [29, 31], // Left Foot (Ankle -> Heel -> Foot Index)
      [28, 30], [30, 32], // Right Foot (Ankle -> Heel -> Foot Index)
    ];

    ctx.lineWidth = 4;
    ctx.strokeStyle = '#00e5ff'; // Vibrant cyan lines for skeleton
    ctx.shadowColor = '#00e5ff';
    ctx.shadowBlur = 8;

    for (const [startIdx, endIdx] of CONNECTIONS) {
      const start = landmarks[startIdx];
      const end = landmarks[endIdx];

      if (start && end) {
        ctx.beginPath();
        ctx.moveTo(start.x * width, start.y * height);
        ctx.lineTo(end.x * width, end.y * height);
        ctx.stroke();
      }
    }

    // Highlight key landmark joints (Shoulders = Yellow, Wrists = Magenta, Feet = Green)
    const KEY_JOINTS = [
      { idx: 0, color: '#00e5ff', radius: 6, label: 'HEAD' }, // Head / Nose
      { idx: 11, color: '#ffea00', radius: 8, label: 'L SHOULDER' }, // L Shoulder
      { idx: 12, color: '#ffea00', radius: 8, label: 'R SHOULDER' }, // R Shoulder
      { idx: 13, color: '#00e5ff', radius: 6 }, // L Elbow
      { idx: 14, color: '#00e5ff', radius: 6 }, // R Elbow
      { idx: 15, color: '#ff007f', radius: 10, label: 'L WRIST' }, // L Wrist
      { idx: 16, color: '#ff007f', radius: 10, label: 'R WRIST' }, // R Wrist
      { idx: 23, color: '#00e5ff', radius: 6 }, // L Hip
      { idx: 24, color: '#00e5ff', radius: 6 }, // R Hip
      { idx: 25, color: '#00e5ff', radius: 6 }, // L Knee
      { idx: 26, color: '#00e5ff', radius: 6 }, // R Knee
      { idx: 27, color: '#00e676', radius: 8 }, // L Ankle/Foot
      { idx: 28, color: '#00e676', radius: 8 }, // R Ankle/Foot
    ];

    for (const joint of KEY_JOINTS) {
      const lm = landmarks[joint.idx];
      if (lm) {
        ctx.shadowColor = joint.color;
        ctx.shadowBlur = 10;
        ctx.fillStyle = joint.color;
        ctx.beginPath();
        ctx.arc(lm.x * width, lm.y * height, joint.radius, 0, 2 * Math.PI);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#ffffff';
        ctx.stroke();
      }
    }

    // Draw wrist connector line (Visualizing arm spread distance)
    const lw = landmarks[15];
    const rw = landmarks[16];
    if (lw && rw) {
      ctx.shadowColor = '#ff007f';
      ctx.shadowBlur = 6;
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 6]);
      ctx.strokeStyle = '#ff007f';
      ctx.beginPath();
      ctx.moveTo(lw.x * width, lw.y * height);
      ctx.lineTo(rw.x * width, rw.y * height);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();
  }

  private notifyStatus(msg: string): void {
    if (this.callbacks.onStatusChange) {
      this.callbacks.onStatusChange(msg);
    }
  }

  private notifyError(err: Error): void {
    if (this.callbacks.onError) {
      this.callbacks.onError(err);
    }
  }

  public isTrackingActive(): boolean {
    return this.isRunning;
  }
}
