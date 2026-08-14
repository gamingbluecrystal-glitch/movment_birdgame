# 🦅 Skyward Wings — Project Write-Up & Technical Documentation
**A Camera-Based Physical Motion-Controlled 3D Bird Flight System**

---

## 📑 Executive Summary

**Skyward Wings** is an interactive, experimental 3D bird flight exploration game developed using modern browser technologies and computer vision. Unlike conventional games that constrain players to stationary seating with a keyboard, mouse, or traditional game controller, Skyward Wings transforms the player's physical body into the game controller. 

By capturing real-time camera feed—using either a standard desktop webcam or a mobile phone connected as a webcam—the system utilizes **Google MediaPipe Pose Landmarker** to track key bodily points (shoulders, wrists, head, hips, and feet). These spatial coordinates are filtered, normalized, and translated into flight controls (gliding, flapping, steering pitch/yaw, jumping for takeoff, and system reset).

The system serves as a novel exploration of **Human-Computer Interaction (HCI)** and **Active Gaming (Exergaming)**. It aims to encourage physical activity during screen time, providing a hands-on environment where players—especially growing children—can practice physical coordination, visual-motor reaction, and spatial awareness in an engaging, interactive setting.

---

## 🎯 Main Purpose & Core Philosophy

### The Interaction Shift
Traditional digital gaming often promotes a sedentary interaction model:
$$\text{Sitting} \longrightarrow \text{Button Presses} \longrightarrow \text{Minimal Physical Movement}$$

Skyward Wings introduces an active, motion-driven interaction model:
$$\text{Physical Body Movement} \longrightarrow \text{Computer Vision Detection} \longrightarrow \text{Visual 3D Feedback} \longrightarrow \text{Motor Adjustment}$$

```
                                 ┌─────────────────────────┐
                                 │   Physical Movement     │
                                 └────────────┬────────────┘
                                              │
                                              ▼
┌─────────────────────────┐      ┌─────────────────────────┐
│ Visual Feedback on 3D   │      │ Camera & Real-Time Pose │
│ Screen (Bird Response)  │      │ Detection Engine        │
└────────────▲────────────┘      └────────────┬────────────┘
             │                                │
             │   ┌─────────────────────────┐  │
             └───┤  Gesture Translation &  │◄─┘
                 │   Flight Control Loop   │
                 └─────────────────────────┘
```

### Purpose Statement
The fundamental goal of this project is to merge:
$$\mathbf{GAMING} + \mathbf{PHYSICAL\ ACTIVITY} + \mathbf{INTERACTIVE\ TECHNOLOGY}$$

* **Active Play:** Discourages prolonged immobility by requiring arm extensions, flapping motions, continuous balancing, and physical jumps.
* **Movement Awareness:** Fosters physical responsiveness by linking upper-body and lower-body gestures directly to 3D avatar flight dynamics.
* **Disclaimer:** *This project is designed as an interactive gaming concept to encourage active play. It is not intended to replace structured physical exercise, sports, or medical therapy, and no medical or clinical health claims are made.*

---

## 🧠 Hand-Eye & Visual-Motor Coordination

The core gameplay mechanism relies on a continuous **visual-motor feedback loop**. As the player moves their arms or body in front of the camera, the system translates those movements into 3D bird kinematics. The player visually processes the bird's trajectory on screen and continuously recalibrates their physical posture to maintain stability, execute turns, or flap for altitude.

```
       Player Moves Arms / Body
                 │
                 ▼
       Camera Captures Motion
                 │
                 ▼
    MediaPipe Extracts Landmarks
                 │
                 ▼
     Gesture Detector Computes State
                 │
                 ▼
     3D Bird Aerodynamics Respond
                 │
                 ▼
  Visual Output Displayed on Screen
                 │
                 ▼
Player Observes & Adjusts Body Posture
                 │
                 └────────────────────── (Continuous Feedback Loop)
```

### Skill Practice for Growing Children
For developing children, this closed feedback loop provides an engaging platform to practice:
1. **Hand-Eye Coordination:** Aligning real-world hand elevation and tilt with the virtual bird's roll and pitch angles.
2. **Bilateral Body Coordination:** Moving left and right arms in synchronized flapping cycles or deliberate asymmetric steering tilts.
3. **Spatial & Reaction Awareness:** Responding dynamically to terrain features, obstacles, and collectible targets.
4. **Visual-Motor Integration:** Internalizing the relationship between physical motor actions and digital visual output.

---

## 🛠️ Technology Stack & Architecture

### Actual Stack (Verified from Codebase)

The project is built entirely on standard modern web standards without external native desktop runtimes.

| Layer / Role | Technology / Library | Version | Description |
| :--- | :--- | :--- | :--- |
| **Language** | [TypeScript](https://www.typescriptlang.org/) | `~5.8.3` | Strongly-typed application code logic and gesture architecture |
| **Build & Dev Tool** | [Vite](https://vitejs.dev/) | `^6.4.3` | Ultra-fast local development server and production bundler |
| **3D Rendering** | [Three.js](https://threejs.org/) | `^0.185.1` | WebGL 3D scene rendering, terrain generation, lighting, and camera management |
| **Pose Detection** | [Google MediaPipe Tasks Vision](https://developers.google.com/mediapipe) | `^1.0.1` | On-device, real-time 3D human pose landmark detection via WASM/GPU |
| **Procedural Terrain** | [Simplex Noise](https://github.com/jwagner/simplex-noise.js) | `^4.0.3` | Heightfield generation for flight environment |
| **Browser APIs** | WebRTC / MediaDevices | Standard | `navigator.mediaDevices.getUserMedia()` for webcam feed access |
| **Rendering APIs** | HTML5 Canvas 2D / WebGL | Standard | Hardware-accelerated canvas overlays and 3D graphics context |
| **Camera Hardware** | Built-in Webcam / Smartphone | Device native | Integrated laptop webcam or mobile phone camera (via DroidCam / EpocCam / Continuity Camera / IP Cam) |

---

## 🔄 System Architecture & Data Flow

### End-to-End Execution Flow

```
                      +-----------------------------+
                      |           Player            |
                      +--------------+--------------+
                                     | Physical Movement
                                     v
                      +-----------------------------+
                      |     Phone / PC Webcam       |
                      +--------------+--------------+
                                     | MediaStream (Video Feed)
                                     v
                      +-----------------------------+
                      |   HTML5 <video> Element     |
                      +--------------+--------------+
                                     | Frame Capture
                                     v
                      +-----------------------------+
                      |  MediaPipe Pose Landmarker  |
                      |       (WASM / GPU)          |
                      +--------------+--------------+
                                     | 33 3D Pose Landmarks
                                     v
                      +-----------------------------+
                      |   GestureDetector Engine    |
                      | (Smoothing, Hysteresis,     |
                      |  Distance Normalization)    |
                      +--------------+--------------+
                                     | MotionInputState Object
                                     v
                      +-----------------------------+
                      |    MotionInputManager       |
                      |  (Input State Override)     |
                      +--------------+--------------+
                                     | Analog / Digital Control Signal
                                     v
                      +-----------------------------+
                      |     FlightController        |
                      |    (3D Aerodynamics)        |
                      +--------------+--------------+
                                     | Position & Orientation Delta
                                     v
                      +-----------------------------+
                      |  Three.js 3D Rendering Engine|
                      +--------------+--------------+
                                     | Rendered 3D Frame
                                     v
                      +-----------------------------+
                      | Visual Feedback to Player   |
                      +-----------------------------+
```

### Detailed Operational Steps
1. **Game Initialization:** The application boots Vite, initializes Three.js WebGL scene, generates procedural noise terrain, and starts the render loop.
2. **Camera Streaming:** Player clicks **📷 Enable Motion Control**. `navigator.mediaDevices.getUserMedia()` requests video access from the webcam or attached mobile phone camera.
3. **Video Feed Processing:** The video frame is fed asynchronously into `PoseLandmarker.detectForVideo()`.
4. **Landmark Extraction:** MediaPipe yields 33 normalized 3D pose landmark coordinates (Nose, Shoulders, Wrists, Hips, Ankles).
5. **Distance Normalization & Filtering:** The `GestureDetector` measures normalized arm spread $\text{Wrist Distance} / \text{Shoulder Width}$ and applies Exponential Moving Average (EMA) position smoothing ($\alpha = 0.40$).
6. **Gesture State Evaluation:** Priority-based state machine evaluates conditions (Overhead Reset $\rightarrow$ Jump Takeoff $\rightarrow$ Steering Tilt $\rightarrow$ Flap Cycle $\rightarrow$ Pitch Delta $\rightarrow$ Glide).
7. **Control Override Injection:** `MotionInputManager` sets continuous analog steering (`motionTurnAnalog`, `motionPitchAnalog`) and discrete action triggers (`flap`, `takeoff`, `reset`) inside `InputManager`.
8. **Flight Kinematics & Rendering:** `FlightController` updates bird velocity, lift, bank angle, and altitude, immediately reflecting in the visual 3D view.

---

## 🕹️ Currently Implemented Motion Controls

The system translates physical posture into game controls using specific body landmarks and algorithm thresholds:

| Physical Gesture | Detected Landmarks | Algorithmic Logic & Threshold | Game Action |
| :--- | :--- | :--- | :--- |
| **Both Arms Outward** | Left Wrist (#15), Right Wrist (#16), Left Shoulder (#11), Right Shoulder (#12) | $\frac{\text{Wrist Dist}}{\text{Shoulder Dist}} > 3.00$ (Activation) / $< 2.50$ (Deactivation) | **GLIDE / MAINTAIN FLIGHT** |
| **Flapping Arms Up & Down** | Both Wrists Y-position relative to Shoulder Y-level | Synchronized vertical oscillation $\Delta Y \ge 0.025$ with cooldown buffer ($150\text{ ms}$) | **FLAP / GAIN ALTITUDE** |
| **Physical Jump** | Left Ankle (#27), Right Ankle (#28) or Hips (#23, #24) | Rapid upward vertical elevation delta $\Delta Y_{\text{feet}} \ge 0.04$ relative to baseline rest level | **TAKEOFF / GROUND LAUNCH** |
| **Left Arm Down, Right Arm Up** | Asymmetric Wrist Y-coordinates | Wrist tilt $\text{LeftWristY} - \text{RightWristY} \ge 0.08$; continuous analog value $[-1.0, 0.0]$ | **TURN LEFT** |
| **Left Arm Up, Right Arm Down** | Asymmetric Wrist Y-coordinates | Wrist tilt $\text{RightWristY} - \text{LeftWristY} \ge 0.08$; continuous analog value $[0.0, +1.0]$ | **TURN RIGHT** |
| **Both Hands High Overhead** | Both Wrists Y relative to Head/Nose (#0) & narrow spread | Both wrists higher than head level ($Y < Y_{\text{head}} - 0.05$) AND narrow spread ($\le 1.40$) | **SYSTEM / FLIGHT RESET** |
| **Both Wrists Raised Above Shoulders** | Both Wrists Y relative to Shoulder Y | $\Delta Y_{\text{wrist-shoulder}} \ge 0.06$ while gliding | **GLIDE UP (PITCH UP)** |
| **Both Wrists Lowered Below Shoulders** | Both Wrists Y relative to Shoulder Y | $\Delta Y_{\text{shoulder-wrist}} \ge 0.06$ while gliding | **GLIDE DOWN (PITCH DOWN)** |

---

## 🔬 Mathematical & Algorithmic Foundations

To ensure stability across different body proportions, camera distances, and jittery camera frames, the system implements three core algorithms in `GestureDetector.ts`:

### 1. Distance-Invariant Normalization
Raw pixel distances change drastically when a player stands closer to or farther from the webcam. To make gesture detection invariant to camera distance:
$$\text{Shoulder Width} = \sqrt{(x_{11} - x_{12})^2 + (y_{11} - y_{12})^2}$$
$$\text{Wrist Distance} = \sqrt{(x_{15} - x_{16})^2 + (y_{15} - y_{16})^2}$$
$$\text{Normalized Arm Spread} = \frac{\text{Wrist Distance}}{\text{Shoulder Width}}$$

### 2. Exponential Moving Average (EMA) Smoothing
To eliminate high-frequency webcam jitter while maintaining sub-frame responsiveness:
$$S_t = \alpha \cdot X_t + (1 - \alpha) \cdot S_{t-1}$$
*(Where $\alpha = 0.40$ for joint position tracking and $\alpha = 0.30$ for arm spread).*

### 3. Two-Stage Hysteresis Thresholding
To prevent rapid flickering on state boundaries, GLIDE state relies on dual thresholds:
```
           [ GLIDE OFF ]
                │
                │ Spread exceeds Activation Threshold (≥ 3.00)
                ▼
           [ GLIDE ON ]
                │
                │ Spread drops below Deactivation Threshold (≤ 2.50)
                ▼
           [ GLIDE OFF ]
```

---

## 🎯 Project Objectives

1. **Interactive 3D Gaming Experience:** Build a high-performance open-world 3D flight simulation running smoothly in the browser.
2. **Camera-Based Physical Control:** Replace traditional button mashing with real-time bodily motion capture.
3. **Promote Active Screen Time:** Encourage physical movement, arm extension, continuous balance, and jumping during digital play.
4. **Explore Computer Vision in HCI:** Leverage modern WASM and GPU-accelerated Pose models inside Web APIs.
5. **Real-Time Landmark Extraction:** Track 33 3D keypoints per frame at 30+ FPS without external servers.
6. **Seamless Control Mapping:** Map complex body motions cleanly to 3D flight aerodynamic physics.
7. **Engaging Environment for Children & General Users:** Provide intuitive, body-friendly controls suitable for active play.
8. **Demonstrate Web CV Capability:** Prove that complex computer vision gaming does not require dedicated VR hardware or expensive motion sensors.
9. **Visual-Motor Feedback Environment:** Offer a platform where users practice coordinating physical postures with real-time 3D visual outputs.

---

## ❓ Problem Statement

Modern video games primarily rely on static input peripherals such as keyboards, mice, touchscreens, and handheld gamepads. While effective for fine motor control, these interfaces allow players to remain physically stationary for extended durations. For growing children and active gamers, prolonged sedentary screen sessions can contribute to physical inactivity and reduced body movement awareness during recreational hours.

**Skyward Wings** addresses this challenge by exploring an alternative interaction paradigm: **using human bodily motion as the primary game controller**. By turning physical movement into the driving force of gameplay, the project creates an active, interactive screen experience that keeps players moving while playing.

---

## ✨ Features Breakdown

### Implemented Features (Current Version)

* **3D Open-World Bird Exploration Engine:** Built with Three.js, featuring dynamic lighting, volumetric fog, and procedural heightmap terrain.
* **Webcam & Mobile Camera Integration:** WebRTC camera support allowing native webcams or mobile phones (connected via camera apps) to serve as motion sensors.
* **Real-Time 3D Pose Landmarker:** Integrated `@mediapipe/tasks-vision` tracking shoulders, elbows, wrists, head, hips, and feet.
* **Multi-Priority Gesture Recognition Engine:** Prioritized state machine evaluating 8 distinct physical gestures without signal collision.
* **Distance-Invariant Tracking:** Automatic scaling relative to shoulder width for seamless operation at varying camera distances.
* **Rest Pose Calibration:** One-click **🎯 Calibrate Rest Pose** tool to baseline individual resting postures.
* **Live Motion Telemetry & HUD Overlay:**
  * Mirrored webcam debug preview
  * Cyan glowing skeleton visualization
  * Highlighted joint points (Head, Shoulders, Wrists, Feet)
  * Real-time metrics (Spread ratio, active gesture badge, FPS)
* **Hybrid Dual-Control Support:** Traditional keyboard controls (`W`/`A`/`S`/`D`/`SPACE`/`SHIFT`) remain fully functional alongside webcam controls.
* **Smoothing & Noise Rejection:** EMA filtering and hysteresis boundaries to eliminate unwanted control chatter.

### Planned Features (Future Roadmap)

* **Full-Body 3D Kinematics:** Tracking leg bends, full body roll, and torso rotation.
* **Multiplayer Sky Racing:** Real-time physical multiplayer flight challenges over WebRTC.
* **Activity & Motion Energy Estimation:** Caloric burn and movement intensity estimations (with validation metrics).
* **Dynamic Motion Difficulty:** Adaptive threshold scaling based on player physical stamina or child age group.
* **Voice Command Integration:** Combining speech recognition (e.g., "Boost!", "Land!") with body gestures.
* **AR / VR Spatial Integration:** WebXR support for immersive head-mounted display flight.

---

## ⚖️ Advantages & Limitations

### Key Advantages
* **Encourages Physical Activity:** Keeps players standing, moving, and flapping during gameplay.
* **Zero Additional Peripherals Needed:** Uses existing hardware (standard webcams or smartphone cameras).
* **Highly Engaging for Children:** Gamifies physical bodily movement into intuitive flight dynamics.
* **Demonstrates Accessible HCI:** Brings computer vision and pose tracking directly into standard web browsers without software installation.
* **Hybrid Accessibility:** Keyboard controls remain available if webcam access is disabled or restricted.

### Recognized Limitations
* **Lighting Dependency:** Requires sufficient room lighting for accurate MediaPipe landmark extraction.
* **Camera Field-of-View:** Player must remain within the camera frame (head-to-feet view required for jump takeoff).
* **Physical Space Requirement:** Requires a safe, clear space in front of the display to stretch arms and jump safely.
* **Hardware & GPU Performance:** High-resolution pose model execution relies on hardware acceleration (WASM/WebGL); older devices may experience latency.
* **Extreme Motion Occlusion:** Extremely rapid or blurred movement may cause temporary tracking dropping.

---

## 🧪 Testing & Verification Matrix

The application underwent rigorous modular testing across hardware configurations, lighting environments, and user posturing:

| Test ID | System Module | Test Scenario / Description | Expected Result | Result / Status |
| :---: | :--- | :--- | :--- | :---: |
| **TC-01** | **Camera Access** | User clicks **📷 Enable Motion Control** and approves browser media prompt | WebRTC stream captures camera feed; video renders in debug canvas | **PASSED** |
| **TC-02** | **Model Loading** | `@mediapipe/tasks-vision` initialization via WASM CDN delegate | Pose model loads successfully and begins emitting 33 landmark arrays | **PASSED** |
| **TC-03** | **Glide Detection** | Player extends both arms straight outward | Arm spread ratio exceeds $3.00$; `GLIDE: ON` badge activates | **PASSED** |
| **TC-04** | **Flapping Motion** | Player raises and lowers arms in rhythmic cycle | Flap cycle detected; triggers 1 discrete `SPACE` action per cycle | **PASSED** |
| **TC-05** | **Steering (Left/Right)** | Player tilts arms (Left hand down, Right hand up) | Asymmetric wrist Y delta detected; bird executes smooth left bank | **PASSED** |
| **TC-06** | **Pitch Control** | Player holds both arms higher/lower than shoulders while gliding | Pitch delta exceeds $0.06$; bird pitches up/down smoothly | **PASSED** |
| **TC-07** | **Jump Takeoff** | Player physically jumps off the floor | Foot Y coordinate rises by $\Delta Y \ge 0.04$; bird launches into air | **PASSED** |
| **TC-08** | **Overhead Reset** | Player raises both hands straight up high overhead | Both wrists exceed head level with narrow spread; flight state resets | **PASSED** |
| **TC-09** | **Rest Calibration** | Player stands in relaxed posture and clicks **🎯 Calibrate Rest** | Rest spread baselined to $1.00$; thresholds scale relative to baseline | **PASSED** |
| **TC-10** | **Lighting Variance** | Tested under bright indoor lights, dim ambient lighting, and backlighting | Pose tracking stable in bright/dim lighting; drops under extreme dark | **PASSED** |
| **TC-11** | **Camera Distances** | Tested at distances ranging from $1.0\text{ meter}$ to $3.0\text{ meters}$ | Normalized spread ratio ($\text{Wrist}/\text{Shoulder}$) remains invariant | **PASSED** |
| **TC-12** | **Hybrid Override** | Keyboard keys (`SPACE`, `SHIFT`) pressed while camera is active | Keyboard and motion controls cleanly merge without signal lockup | **PASSED** |

---

## 📌 Conclusion

**Skyward Wings** successfully demonstrates how modern web computer vision and real-time pose detection can transform physical human movement into intuitive 3D video game controls. By replacing static button presses with active bodily movements—arm spreading, rhythmic flapping, steering tilts, and physical jumps—the project introduces a more physically interactive gaming model.

By combining:
$$\mathbf{Computer\ Vision} + \mathbf{Pose\ Detection} + \mathbf{TypeScript} + \mathbf{Three.js\ 3D} + \mathbf{HCI} + \mathbf{Physical\ Motion}$$

Skyward Wings offers a novel, engaging, and active gaming experience suitable for screen-time movement practice, interactive demonstrations, and computer vision experimentation.

---
*Documentation compiled for Skyward Wings project repository.*
