/**
 * CalciumScan.com Hyper-Visual 3D Cardiac & Arterial Lumen Flythrough Engine
 * Built with Three.js — Vibrant Cinematic Shaders, Luminous Artery Pulsing & Sparkling Calcium Plaque
 */
class HeartJourneyRenderer {
  constructor() {
    this.canvas = document.getElementById('heart-canvas');
    this.scrollProgress = 0;
    this.targetProgress = 0;

    // Three.js instances
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    
    // 3D Objects
    this.heartGroup = new THREE.Group();
    this.arteryGroup = new THREE.Group();
    this.plaqueMeshes = [];
    this.bloodCells = [];
    this.arteryLights = [];
    this.scanRings = [];
    this.clock = new THREE.Clock();
  }

  init() {
    if (!this.canvas) return;

    // 1. WebGL Renderer with High Precision & Bloom-friendly tone mapping
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.4;

    // 2. Scene & Dynamic Perspective Camera
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x03060c, 0.035);

    this.camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 100);
    this.camera.position.set(0, 0, 7.5);

    // 3. Cinematic Multi-Point Lighting System
    this.setupLighting();

    // 4. Build 3D Assets
    this.buildLuminousHeart();
    this.buildArterialLumenTunnel();
    this.buildLaserCTScanEffects();

    // 5. Window Resize Handler
    window.addEventListener('resize', () => this.onResize());

    // 6. Start Render Loop
    this.animate();
  }

  setupLighting() {
    // Deep Ambient Glow
    const ambientLight = new THREE.AmbientLight(0x0a192f, 2.0);
    this.scene.add(ambientLight);

    // Dynamic Electric Cyan Key Light
    this.cyanLight = new THREE.PointLight(0x00f2fe, 5, 25);
    this.cyanLight.position.set(4, 4, 6);
    this.scene.add(this.cyanLight);

    // Arterial Crimson Neon Rim Light
    this.rimLight = new THREE.PointLight(0xff0055, 6, 22);
    this.rimLight.position.set(-4, -2, 4);
    this.scene.add(this.rimLight);

    // Golden Calcium Plaque Focus Light
    this.goldPlaqueLight = new THREE.PointLight(0xffd700, 4, 15);
    this.goldPlaqueLight.position.set(0, 0, -6);
    this.scene.add(this.goldPlaqueLight);

    // Directional Sunlight for specular sheen
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
    dirLight.position.set(2, 6, 5);
    this.scene.add(dirLight);
  }

  buildLuminousHeart() {
    // 1. High-Detail Anatomical Ventricle / Heart Body
    const heartGeo = new THREE.SphereGeometry(1.65, 80, 80);
    const pos = heartGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      // Anatomical ventricular elongation and apex taper
      if (y < 0) {
        x *= (1 + y * 0.3);
        z *= (1 + y * 0.3);
      }
      // Left ventricle prominence
      if (x < 0) {
        y += Math.sin(x * 1.6) * 0.25;
      }
      pos.setXYZ(i, x * 1.05, y * 1.18, z * 0.9);
    }
    heartGeo.computeVertexNormals();

    const heartMat = new THREE.MeshPhysicalMaterial({
      color: 0x80081b,
      roughness: 0.25,
      metalness: 0.15,
      clearcoat: 0.6,
      clearcoatRoughness: 0.2,
      emissive: 0x330008,
      emissiveIntensity: 0.8
    });

    this.heartMesh = new THREE.Mesh(heartGeo, heartMat);
    this.heartGroup.add(this.heartMesh);

    // 2. Aortic Arch & Pulmonary Trunk (Vibrant ruby vessels)
    const aortaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.3, 0),
      new THREE.Vector3(0.35, 2.1, -0.2),
      new THREE.Vector3(1.0, 2.35, -0.4),
      new THREE.Vector3(1.4, 1.7, -0.5),
      new THREE.Vector3(1.45, 0.4, -0.6)
    ]);
    const aortaGeo = new THREE.TubeGeometry(aortaCurve, 50, 0.34, 20, false);
    const aortaMat = new THREE.MeshPhysicalMaterial({
      color: 0xa80d24,
      roughness: 0.2,
      metalness: 0.2,
      clearcoat: 0.8,
      emissive: 0x4d000f,
      emissiveIntensity: 0.7
    });
    this.aortaMesh = new THREE.Mesh(aortaGeo, aortaMat);
    this.heartGroup.add(this.aortaMesh);

    // 3. Glowing Left Anterior Descending (LAD) & Coronary Network
    const ladCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.2, 1.2, 0.75),
      new THREE.Vector3(0.45, 0.6, 1.18),
      new THREE.Vector3(0.35, -0.15, 1.28),
      new THREE.Vector3(0.12, -0.85, 1.08),
      new THREE.Vector3(0.02, -1.45, 0.65)
    ]);
    const ladGeo = new THREE.TubeGeometry(ladCurve, 60, 0.09, 16, false);
    const ladMat = new THREE.MeshStandardMaterial({
      color: 0xff0055,
      emissive: 0xff0055,
      emissiveIntensity: 2.2,
      roughness: 0.1
    });
    this.ladMesh = new THREE.Mesh(ladGeo, ladMat);
    this.heartGroup.add(this.ladMesh);

    // Branching Diagonal Arteries
    const branch1Curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.45, 0.6, 1.18),
      new THREE.Vector3(0.9, 0.2, 0.95),
      new THREE.Vector3(1.2, -0.4, 0.6)
    ]);
    const branch1Geo = new THREE.TubeGeometry(branch1Curve, 30, 0.05, 12, false);
    const branch1Mesh = new THREE.Mesh(branch1Geo, ladMat);
    this.heartGroup.add(branch1Mesh);

    // 4. Volumetric Bioluminescent Space Particles
    const particleGeo = new THREE.BufferGeometry();
    const count = 450;
    const pCoords = new Float32Array(count * 3);
    for (let i = 0; i < count * 3; i += 3) {
      pCoords[i] = (Math.random() - 0.5) * 14;
      pCoords[i + 1] = (Math.random() - 0.5) * 14;
      pCoords[i + 2] = (Math.random() - 0.5) * 14;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pCoords, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x00f2fe,
      size: 0.045,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending
    });
    this.particles = new THREE.Points(particleGeo, particleMat);
    this.scene.add(this.particles);

    this.scene.add(this.heartGroup);
  }

  buildArterialLumenTunnel() {
    // 3D Curved Tubular Tunnel (Interior of coronary artery)
    const tunnelCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.35, -0.15, 1.28),
      new THREE.Vector3(0.2, -0.3, -1.0),
      new THREE.Vector3(0.0, -0.1, -4.0),
      new THREE.Vector3(-0.35, 0.2, -7.0),
      new THREE.Vector3(0.1, -0.2, -10.0),
      new THREE.Vector3(0.0, 0.0, -14.5)
    ]);

    const tunnelGeo = new THREE.TubeGeometry(tunnelCurve, 140, 0.82, 32, false);
    const tunnelMat = new THREE.MeshPhysicalMaterial({
      color: 0x6e0d1c,
      roughness: 0.3,
      metalness: 0.2,
      side: THREE.BackSide,
      emissive: 0x33000b,
      emissiveIntensity: 0.6,
      clearcoat: 0.5
    });

    this.arteryTunnel = new THREE.Mesh(tunnelGeo, tunnelMat);
    this.arteryGroup.add(this.arteryTunnel);

    // Glowing Crystalline Calcified Plaque Clusters (Agatston Deposits)
    const plaqueData = [
      { x: 0.28, y: -0.18, z: -4.5, scale: 0.26, score: 140 },
      { x: -0.32, y: 0.20, z: -6.8, scale: 0.32, score: 280 },
      { x: 0.18, y: -0.28, z: -8.8, scale: 0.38, score: 410 },
      { x: -0.22, y: -0.12, z: -10.2, scale: 0.24, score: 95 }
    ];

    plaqueData.forEach((p) => {
      // Crystalline multi-faceted mineral geometry
      const plaqueGeo = new THREE.IcosahedronGeometry(p.scale, 1);
      const plaqueMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.15,
        metalness: 0.9,
        emissive: 0xffd700,
        emissiveIntensity: 2.0
      });
      const mesh = new THREE.Mesh(plaqueGeo, plaqueMat);
      mesh.position.set(p.x, p.y, p.z);
      mesh.userData = { score: p.score, baseScale: p.scale };
      this.plaqueMeshes.push(mesh);
      this.arteryGroup.add(mesh);

      // Holographic Neon CT Target Crosshair Ring
      const ringGeo = new THREE.RingGeometry(p.scale * 1.3, p.scale * 1.5, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x00f2fe,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.set(p.x, p.y, p.z + 0.05);
      ring.rotation.x = Math.PI / 2;
      this.scanRings.push(ring);
      this.arteryGroup.add(ring);
    });

    // Floating Red Blood Cells (Erythrocytes)
    const rbcGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.03, 16);
    const rbcMat = new THREE.MeshPhysicalMaterial({
      color: 0xdd1122,
      roughness: 0.15,
      metalness: 0.2,
      clearcoat: 0.9,
      emissive: 0x66000c,
      emissiveIntensity: 0.5
    });

    for (let i = 0; i < 50; i++) {
      const rbc = new THREE.Mesh(rbcGeo, rbcMat);
      rbc.position.set(
        (Math.random() - 0.5) * 0.7,
        (Math.random() - 0.5) * 0.7,
        -1.5 - Math.random() * 12
      );
      rbc.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
      this.bloodCells.push(rbc);
      this.arteryGroup.add(rbc);
    }

    this.scene.add(this.arteryGroup);
  }

  buildLaserCTScanEffects() {
    // Concentric Neon Laser Scanner Slice Rings
    const ringGeo = new THREE.RingGeometry(2.2, 2.25, 64);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x00f2fe,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.35
    });
    this.ctScanSlice = new THREE.Mesh(ringGeo, ringMat);
    this.ctScanSlice.position.set(0, 0, 0);
    this.scene.add(this.ctScanSlice);
  }

  setScrollProgress(p) {
    this.targetProgress = Math.max(0, Math.min(1, p));
  }

  updateCameraFlyThrough(delta) {
    // Ultra smooth interpolation
    this.scrollProgress += (this.targetProgress - this.scrollProgress) * 0.085;
    const p = this.scrollProgress;
    const time = this.clock.getElapsedTime();

    // Cardiac Pulse (Realistic Lub-Dub pulse motion)
    const beatPhase = (time * 1.3) % 1.0;
    let cardiacScale = 1.0;
    if (beatPhase < 0.15) {
      cardiacScale = 1.0 + Math.sin(beatPhase / 0.15 * Math.PI) * 0.045;
    } else if (beatPhase >= 0.20 && beatPhase < 0.35) {
      cardiacScale = 1.0 + Math.sin((beatPhase - 0.20) / 0.15 * Math.PI) * 0.025;
    }

    if (this.heartMesh) {
      this.heartMesh.scale.set(cardiacScale, cardiacScale, cardiacScale);
    }

    // Dynamic LAD Artery Blood Flow Pulse (Glowing emissive wave)
    if (this.ladMesh) {
      this.ladMesh.material.emissiveIntensity = 1.8 + Math.sin(time * 6.0) * 0.9;
    }

    // CT Scan Laser Plane sweep
    if (this.ctScanSlice) {
      this.ctScanSlice.position.y = Math.sin(time * 1.5) * 1.5;
      this.ctScanSlice.rotation.z += 0.01;
    }

    // CAMERA CHOREOGRAPHY
    if (p < 0.25) {
      // Stage 1: Macro Heart Anatomy View (360 Orbit)
      const stageP = p / 0.25;
      this.camera.position.x = Math.sin(stageP * 0.9) * 2.8;
      this.camera.position.y = 0.2 + stageP * 0.2;
      this.camera.position.z = 7.5 - stageP * 3.6;
      this.camera.lookAt(0, 0, 0);

      this.heartGroup.rotation.y = time * 0.18 + stageP * 0.6;
      this.cyanLight.intensity = 5;
      this.rimLight.intensity = 6;

    } else if (p < 0.58) {
      // Stage 2: Diving into LAD Coronary Artery Branch
      const stageP = (p - 0.25) / 0.33;
      this.heartGroup.rotation.y = 0.6 * (1 - stageP);

      this.camera.position.x = THREE.MathUtils.lerp(1.2, 0.35, stageP);
      this.camera.position.y = THREE.MathUtils.lerp(0.4, -0.15, stageP);
      this.camera.position.z = THREE.MathUtils.lerp(3.9, 1.28, stageP);
      this.camera.lookAt(0.35, -0.15, 1.28 - stageP * 2.0);

      this.cyanLight.intensity = 6;

    } else if (p < 0.88) {
      // Stage 3: Inside Arterial Lumen (Calcified Plaque & Agatston Detection)
      const stageP = (p - 0.58) / 0.30;
      const currentZ = THREE.MathUtils.lerp(1.28, -11.0, stageP);

      this.camera.position.set(
        Math.sin(stageP * Math.PI * 2) * 0.12,
        Math.cos(stageP * Math.PI) * 0.08,
        currentZ
      );
      this.camera.lookAt(0, 0, currentZ - 2.8);

      // Light up Plaque Minerals & Spin CT target rings
      this.plaqueMeshes.forEach((mesh, idx) => {
        mesh.rotation.x += 0.02;
        mesh.rotation.y += 0.025;
        const dist = Math.abs(mesh.position.z - currentZ);
        if (dist < 1.8) {
          mesh.material.emissiveIntensity = 3.5 + Math.sin(time * 8.0) * 1.2;
          mesh.scale.setScalar(mesh.userData.baseScale * 1.2);
        } else {
          mesh.material.emissiveIntensity = 1.2;
          mesh.scale.setScalar(mesh.userData.baseScale);
        }
      });

      this.scanRings.forEach((ring) => {
        ring.rotation.z += 0.03;
      });

      // Flow Red Blood Cells
      this.bloodCells.forEach((rbc) => {
        rbc.rotation.x += 0.015;
        rbc.rotation.y += 0.02;
      });

    } else {
      // Stage 4 & 5: Emerging into Clinical Booking Portal
      const stageP = (p - 0.88) / 0.12;
      this.camera.position.z = THREE.MathUtils.lerp(-11.0, -15.0, stageP);
      this.camera.position.y = THREE.MathUtils.lerp(0.0, 0.3, stageP);
      this.camera.lookAt(0, 0, -20);
    }
  }

  onResize() {
    if (!this.camera || !this.renderer) return;
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  animate() {
    requestAnimationFrame(() => this.animate());
    const delta = this.clock.getDelta();
    this.updateCameraFlyThrough(delta);
    this.renderer.render(this.scene, this.camera);
  }
}

window.heartJourney = new HeartJourneyRenderer();
