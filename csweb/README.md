# 🫀 CalciumScan.com — Interactive 3D Heart Fly-Through & Scrollytelling

An interactive, scroll-driven 3D anatomical fly-through and patient scheduling experience for **CalciumScan.com**.

As the user scrolls, the camera zooms through the human heart, dives into the **Left Anterior Descending (LAD) coronary artery**, inspects calcified arterial plaque under CT scan beams, explains the **Agatston Calcium Score**, and lands directly into the **Clinical Booking Scheduler**.

---

## 🚀 Quick Start (Run Locally)

You can run this project instantly with any local HTTP server or Vite:

### Option 1: Python HTTP Server (Zero Install)
```bash
python3 -m http.server 3000
# Open http://localhost:3000 in your browser
```

### Option 2: Vite Dev Server
```bash
npm install
npm run dev
```

---

## 🎨 Dual Visual Engines

1. **Mode A: Real-Time Procedural 3D WebGL (Active by default)**:
   - Built with Three.js.
   - Dynamic 3D anatomical heart mesh with beating pulse animation.
   - Smooth curved arterial lumen tunnel with flowing erythrocytes and glowing calcified plaque deposits.
   - Laser CT crosshairs and real-time biometric depth HUD.

2. **Mode B: AI Video / Image Sequence Scrubber (Runway / Higgsfield)**:
   - Scrub through pre-rendered AI video frames mapped 1:1 to scroll position.

---

## 🎬 How to Generate & Import Custom AI Video (Runway / Higgsfield / Kling)

### Step 1: Generate the Fly-Through Video
* **Prompt Example for Runway Gen-3 Alpha / Higgsfield**:
  > *"Cinematic hyper-realistic medical 3D animation, continuous seamless camera zoom forward flying inside a human heart, diving directly into the coronary artery vessel, exploring arterial lumen walls with glowing calcified plaque deposits, 8k render, octane render, smooth forward motion."*

### Step 2: Extract Frames to WebP
Run ffmpeg to extract ~150 to 200 optimized frames:
```bash
mkdir -p assets/frames
ffmpeg -i your_heart_video.mp4 -vf "fps=30,scale=1920:-1" -q:v 80 assets/frames/frame_%03d.webp
```

### Step 3: Toggle Mode
Click **"AI Visuals"** in the top navigation bar to activate Image Sequence Mode.

---

## 📁 Project Structure

```
csweb/
├── index.html              # Main single-page application & HUD markup
├── css/
│   └── style.css           # Glassmorphism, animations, & medical HUD styles
├── js/
│   ├── app.js              # Application coordinator
│   ├── heartRenderer.js    # Three.js 3D Heart & Lumen Tunnel Engine
│   ├── scrollytelling.js   # GSAP ScrollTrigger & HUD synchronization
│   ├── soundEngine.js      # Web Audio API synthetic heartbeat engine
│   └── booking.js          # Multi-step clinical appointment scheduler
├── assets/                 # Custom images, video, and frame sequences
└── package.json            # Vite configuration
```
