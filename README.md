# 🦅 Skyward Wings — 3D Motion-Controlled Bird Exploration Game

[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-blue.svg?logo=typescript)](https://www.typescriptlang.org/)
[![Three.js](https://img.shields.io/badge/Three.js-0.185-black.svg?logo=three.js)](https://threejs.org/)
[![Google MediaPipe](https://img.shields.io/badge/Google_MediaPipe-Tasks_Vision-4285F4.svg?logo=google)](https://developers.google.com/mediapipe)
[![Vite](https://img.shields.io/badge/Vite-6.4-646CFF.svg?logo=vite)](https://vitejs.dev/)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

> **Transform your physical body into a 3D bird flight controller using real-time webcam pose detection and browser-based computer vision.**

---

## 🌟 Overview

**Skyward Wings** is an innovative, open-world 3D bird exploration game built with **TypeScript**, **Three.js**, and **Google MediaPipe Pose Landmarker**. 

Unlike conventional sedentary games controlled by keyboard presses or gamepads, **Skyward Wings** bridges physical movement and digital play. By leveraging your webcam (or mobile phone connected as a webcam), the game tracks your body's keypoints in real time—translating arm spreads, rhythmic flapping, torso tilts, and physical jumps into intuitive, realistic bird aerodynamics.

Designed as an exploration of **Human-Computer Interaction (HCI)** and **Active Play (Exergaming)**, Skyward Wings provides a fun, health-conscious gaming experience that practices visual-motor coordination, reaction speed, and spatial balance for players of all ages.

---

## ✨ Key Features

- 🦅 **Real-Time Body Pose Flight Control:** Fly by spreading your arms, flap to gain altitude, tilt your upper body to bank and steer, pitch up/down by raising/lowering hands, and physically jump off the ground to take off!
- 📷 **Webcam & Mobile Camera Support:** Works out-of-the-box with standard USB webcams, integrated laptop cameras, or mobile smartphones connected via camera apps (DroidCam, EpocCam, Continuity Camera, IP Cam).
- 🎛️ **Live Motion Debug Telemetry HUD:** Built-in mirrored camera preview overlay featuring:
  - Real-time cyan skeletal wireframe tracking 33 3D keypoints
  - Distance-invariant spread ratios and active state telemetry
  - One-click **🎯 Rest Pose Calibration** and threshold sliders
- 🌍 **Procedural 3D Environment:** Vast open world featuring procedural Simplex Noise heightmap terrain, dynamic volumetric fog, rivers, mountain peaks, and collectible items.
- ☀️ **Dynamic Day/Night & Weather Systems:** Real-time sun/moon illumination cycles, atmospheric ambient light transitions, dynamic cloud formations, rain, and thermal updrafts.
- 🪶 **Multiple Playable Bird Species:** Switch between agile falcons, soaring eagles, owls, and swift hummingbirds—each with distinct flight physics, maneuverability, and speed parameters.
- ⌨️ **Hybrid Dual-Control System:** Keyboard and mouse controls (`W`/`A`/`S`/`D`/`SPACE`/`SHIFT`) remain 100% active and seamlessly blend with computer vision gesture inputs.

---

## 🚀 Quick Start Guide

### Prerequisites
- [Node.js](https://nodejs.org/) (v18.0.0 or higher recommended)
- [npm](https://www.npmjs.com/) (v9.0.0 or higher)
- A device with a connected camera (built-in webcam, USB camera, or mobile phone webcam)

### 1. Clone the Repository
```bash
git clone https://github.com/gamingbluecrystal-glitch/movment_birdgame.git
cd movment_birdgame
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Start Development Server
```bash
npm run dev
```
Open your browser and navigate to `http://localhost:5173/`.

### 4. Production Build & Preview
To compile the TypeScript project and test the production bundle:
```bash
npm run build
npm run preview
```

---

## 📷 How to Enable & Use Motion Controls

1. Launch the game in your browser (`http://localhost:5173`).
2. Click the **📷 Enable Motion Control** button in the top-right HUD panel.
3. Grant camera permissions when prompted by your browser.
4. Stand or sit in clear view of your camera.
5. Watch the **Motion Control Telemetry Debug Panel** appear with your live skeletal tracking preview.

---

## 👐 Motion Gestures & Flight Controls Reference

| Physical Gesture | Body Landmarks Tracked | Algorithmic Condition / Math | Game Action |
| :--- | :--- | :--- | :--- |
| **Both Arms Outward** | Left Wrist (#15), Right Wrist (#16), Shoulders (#11, #12) | $\frac{\text{Wrist Dist}}{\text{Shoulder Dist}} > 1.45$ (Activation) / $< 1.25$ (Deactivation) | **GLIDE / MAINTAIN FLIGHT** |
| **Flap Arms Up & Down** | Both Wrists Y relative to Shoulder level | Vertical wrist oscillation $\Delta Y \ge 0.025$ with $150\text{ms}$ cooldown | **FLAP / ELEVATION GAIN** |
| **Tilt Left Arm Down, Right Up** | Asymmetric Wrist Y-coordinates | $\text{LeftWristY} - \text{RightWristY} \ge 0.08$ (Analog range $[-1.0, 0.0]$) | **BANK & TURN LEFT** |
| **Tilt Right Arm Down, Left Up** | Asymmetric Wrist Y-coordinates | $\text{RightWristY} - \text{LeftWristY} \ge 0.08$ (Analog range $[0.0, +1.0]$) | **BANK & TURN RIGHT** |
| **Wrists Above Shoulders** | Both Wrists Y higher than Shoulders Y | $\Delta Y_{\text{wrist-shoulder}} \ge 0.06$ while gliding | **PITCH UP (CLIMB)** |
| **Wrists Below Shoulders** | Both Wrists Y lower than Shoulders Y | $\Delta Y_{\text{shoulder-wrist}} \ge 0.06$ while gliding | **PITCH DOWN (DIVE)** |
| **Physical Jump Up** | Both Ankles (#27, #28) or Hips (#23, #24) | Upward foot elevation delta $\Delta Y_{\text{feet}} \ge 0.04$ from rest | **GROUND TAKEOFF** |
| **Both Hands Overhead** | Wrists Y above Head (#0) & narrow spread | $Y_{\text{wrist}} < Y_{\text{head}} - 0.05$ AND spread $\le 1.40$ | **SYSTEM / FLIGHT RESET** |

---

## ⌨️ Dual Controls & Keyboard Fallback

If camera controls are disabled or in low-light environments, standard keyboard controls are 100% supported:

| Key | Keyboard Action |
| :--- | :--- |
| **`W` / `S`** | Pitch Down / Pitch Up |
| **`A` / `D`** | Bank / Turn Left & Right |
| **`SPACE`** | Flap Wings / Gain Altitude |
| **`SHIFT`** | Toggle Glide Mode |
| **`T`** | Ground Launch / Takeoff |
| **`C`** | Switch Camera Perspective (Third-Person / First-Person / Free View) |
| **`R`** | Reset Bird Position & Orientation |
| **`ESC`** | Toggle Pause Menu & Audio Settings |

---

## 🔬 Mathematical & Algorithmic Foundations

To deliver reliable, sub-frame motion controls across diverse camera resolution settings, body types, and lighting conditions, three main mathematical algorithms are implemented in `GestureDetector.ts`:

### 1. Distance-Invariant Normalization
Raw pixel coordinates vary depending on how close the user stands to the camera. To make detection invariant to camera distance:
$$\text{Shoulder Width} = \sqrt{(x_{11} - x_{12})^2 + (y_{11} - y_{12})^2}$$
$$\text{Wrist Distance} = \sqrt{(x_{15} - x_{16})^2 + (y_{15} - y_{16})^2}$$
$$\text{Normalized Arm Spread} = \frac{\text{Wrist Distance}}{\text{Shoulder Width}}$$

### 2. Exponential Moving Average (EMA) Smoothing
To eliminate high-frequency webcam sensor noise and jitter while maintaining frame responsiveness:
$$S_t = \alpha \cdot X_t + (1 - \alpha) \cdot S_{t-1}$$
*(where $\alpha = 0.40$ for joint positions and $\alpha = 0.30$ for arm spread).*

### 3. Two-Stage Hysteresis State Machine
To prevent rapid flickering at state boundaries, `GLIDE` state relies on dual activation/deactivation hysteresis thresholds:
```
           [ GLIDE: OFF ]
                 │
                 │ Arm Spread exceeds Activation Threshold (≥ 1.45)
                 ▼
           [ GLIDE: ON ]
                 │
                 │ Arm Spread drops below Deactivation Threshold (≤ 1.25)
                 ▼
           [ GLIDE: OFF ]
```

---

## 🔄 System Architecture & Data Flow

```
                      +-----------------------------+
                      |       Player Movement       |
                      +--------------+--------------+
                                     |
                                     v
                      +-----------------------------+
                      |     Webcam / Phone Stream   |
                      +--------------+--------------+
                                     | WebRTC Video Frame
                                     v
                      +-----------------------------+
                      |  MediaPipe Pose Landmarker  |
                      |   (3D Keypoints WASM/GPU)   |
                      +--------------+--------------+
                                     | 33 3D Pose Landmarks
                                     v
                      +-----------------------------+
                      |    GestureDetector Engine   |
                      | (EMA Smoothing, Hysteresis, |
                      |   Invariant Normalization)  |
                      +--------------+--------------+
                                     | MotionInputState Object
                                     v
                      +-----------------------------+
                      |     MotionInputManager      |
                      |  (Input State Dispatcher)   |
                      +--------------+--------------+
                                     | Analog / Digital Control Signal
                                     v
                      +-----------------------------+
                      |      FlightController       |
                      |  (3D Aerodynamics Physics)  |
                      +--------------+--------------+
                                     | Delta Position & Matrix
                                     v
                      +-----------------------------+
                      |  Three.js WebGL 3D Render   |
                      +-----------------------------+
```

---

## 🛠️ Tech Stack

| Layer | Technology | Description |
| :--- | :--- | :--- |
| **Language** | [TypeScript](https://www.typescriptlang.org/) | Type-safe system architecture, flight math, and HCI event pipeline |
| **Rendering Engine** | [Three.js](https://threejs.org/) | Hardware-accelerated WebGL 3D graphics, terrain mesh, lighting, and camera systems |
| **Computer Vision** | [@mediapipe/tasks-vision](https://developers.google.com/mediapipe) | Real-time on-device WASM/GPU pose landmark detection (33 keypoints) |
| **Build System** | [Vite](https://vitejs.dev/) | Next-generation ESM development server and bundler |
| **Procedural Generation** | [Simplex Noise](https://github.com/jwagner/simplex-noise.js) | Procedural heightfield terrain generation |

---

## 🔧 Calibration & Troubleshooting

- **Calibrate Rest Pose:** Stand in front of your camera in your default resting posture and click **🎯 Calibrate Rest Pose**. This sets your rest posture as baseline ($1.00$).
- **Adjust Sliders:** Use the live sliders in the debug widget to fine-tune `Activation Threshold` and `Deactivation Threshold` to fit your room space.
- **Lighting:** Ensure adequate room lighting so MediaPipe can detect shoulders and wrists clearly. Avoid extreme backlighting.
- **Camera In Use:** Ensure no other application (Zoom, Teams, Discord) is locking your camera device.
- **Distance:** Position yourself $1.5$ to $2.5$ meters away from your camera for full-body jumping detection, or closer for upper-body gliding.

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.

---

## 🦅 Acknowledgments & Inspiration

- [Google MediaPipe](https://developers.google.com/mediapipe) for providing high-performance, browser-native computer vision models.
- [Three.js Community](https://threejs.org/) for powerful 3D WebGL primitives and render pipelines.