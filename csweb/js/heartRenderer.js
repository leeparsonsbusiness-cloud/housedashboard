/**
 * CalciumScan 3D Heart & Arterial Fly-Through Engine
 * Built with Three.js for procedural real-time 3D scrollytelling + AI Frame Sequence support.
 */
class HeartJourneyRenderer {
  constructor() {
    this.canvas = document.getElementById('heart-canvas');
    this.seqCanvas = document.getElementById('sequence-canvas');
    this.mode = 'webgl'; // 'webgl' or 'sequence'
    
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
    this.scanGrid = null;
    this.clock = new THREE.Clock();

    // Sequence Frame Loader
    this.frames = [];
    this.totalFrames = 150;
    this.framesLoaded = 0;
  }

  init() {
    if (!this.canvas) return;

    // 1. Setup Three.js Renderer
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;

    // 2. Setup Scene & Camera
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x05070d, 0.04);

    this.camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
    this.camera.position.set(0, 0, 8);

    // 3. Setup Lighting
    this.setupLights();

    // 4. Build Procedural 3D Anatomical Assets
    this.build3DHeartAnatomy();
    this.buildArterialLumenTunnel();
    this.buildCTScanHUD();

    // 5. Setup Window Resize Handler
    window.addEventListener('resize', () => this.onResize());

    // 6. Start Render Loop
    this.animate();
  }

  setupLights() {
    const ambientLight = new THREE.AmbientLight(0x1a2639, 1.5);
    this.scene.add(ambientLight);

    // Key Light (Cyan CT Scanner Beam)
    this.keyLight = new THREE.PointLight(0x00f2fe, 3, 20);
    this.keyLight.position.set(4, 5, 6);
    this.scene.add(this.keyLight);

    // Fill Light (Crimson Arterial Glow)
    this.fillLight = new THREE.PointLight(0xff2a5f, 3.5, 18);
    this.fillLight.position.set(-4, -3, 3);
    this.scene.add(this.fillLight);

    // Gold Calcification Accent Light
    this.goldLight = new THREE.PointLight(0xffd15c, 2.5, 12);
    this.goldLight.position.set(0, 0, -5);
    this.scene.add(this.goldLight);
  }

  build3DHeartAnatomy() {
    // 1. Organic Heart Body (Constructed from deformed spherical and lobed geometries)
    const heartGeo = new THREE.SphereGeometry(1.6, 64, 64);
    
    // Anatomical deformation for ventricles and atria
    const pos = heartGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let x = pos.getX(i);
      let y = pos.getY(i);
      let z = pos.getZ(i);

      // Taper the apex (bottom of heart)
      if (y < 0) {
        x *= (1 + y * 0.25);
        z *= (1 + y * 0.25);
      }
      // Left ventricle curvature
      if (x < 0) {
        y += Math.sin(x * 1.5) * 0.2;
      }
      pos.setXYZ(i, x, y * 1.15, z * 0.85);
    }
    heartGeo.computeVertexNormals();

    const heartMat = new THREE.MeshStandardMaterial({
      color: 0x9b111e,
      roughness: 0.35,
      metalness: 0.2,
      emissive: 0x3d000a,
      emissiveIntensity: 0.6,
      wireframe: false
    });

    this.heartMesh = new THREE.Mesh(heartGeo, heartMat);
    this.heartGroup.add(this.heartMesh);

    // 2. Aortic Arch & Major Vessels
    const aortaCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 1.2, 0),
      new THREE.Vector3(0.3, 2.0, -0.2),
      new THREE.Vector3(0.9, 2.3, -0.4),
      new THREE.Vector3(1.3, 1.7, -0.5),
      new THREE.Vector3(1.4, 0.4, -0.6)
    ]);
    const aortaGeo = new THREE.TubeGeometry(aortaCurve, 40, 0.32, 16, false);
    const aortaMat = new THREE.MeshStandardMaterial({
      color: 0xba1327,
      roughness: 0.3,
      metalness: 0.1,
      emissive: 0x47020b,
      emissiveIntensity: 0.5
    });
    this.aortaMesh = new THREE.Mesh(aortaGeo, aortaMat);
    this.heartGroup.add(this.aortaMesh);

    // 3. Coronary Artery Branches on Surface (Left Anterior Descending - LAD)
    const ladCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.2, 1.1, 0.7),
      new THREE.Vector3(0.4, 0.5, 1.1),
      new THREE.Vector3(0.3, -0.2, 1.2),
      new THREE.Vector3(0.1, -0.9, 1.0),
      new THREE.Vector3(0.0, -1.5, 0.6)
    ]);
    const ladGeo = new THREE.TubeGeometry(ladCurve, 50, 0.08, 12, false);
    const ladMat = new THREE.MeshStandardMaterial({
      color: 0xff3366,
      emissive: 0xff0044,
      emissiveIntensity: 1.2,
      roughness: 0.2
    });
    this.ladMesh = new THREE.Mesh(ladGeo, ladMat);
    this.heartGroup.add(this.ladMesh);

    // 4. Floating Atmospheric Bio-Particles
    const particleGeo = new THREE.BufferGeometry();
    const particleCount = 350;
    const pCoords = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i += 3) {
      pCoords[i] = (Math.random() - 0.5) * 12;
      pCoords[i + 1] = (Math.random() - 0.5) * 12;
      pCoords[i + 2] = (Math.random() - 0.5) * 12;
    }
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pCoords, 3));
    const particleMat = new THREE.PointsMaterial({
      color: 0x00f2fe,
      size: 0.04,
      transparent: true,
      opacity: 0.6,
      blending: THREE.AdditiveBlending
    });
    this.particles = new THREE.Points(particleGeo, particleMat);
    this.scene.add(this.particles);

    this.scene.add(this.heartGroup);
  }

  buildArterialLumenTunnel() {
    // 3D Curved Tubular Tunnel simulating the interior of the coronary artery
    const tunnelCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.3, -0.2, 1.2),
      new THREE.Vector3(0.2, -0.3, -1.0),
      new THREE.Vector3(0.0, -0.1, -4.0),
      new THREE.Vector3(-0.3, 0.2, -7.0),
      new THREE.Vector3(0.1, -0.2, -10.0),
      new THREE.Vector3(0.0, 0.0, -14.0)
    ]);

    const tunnelGeo = new THREE.TubeGeometry(tunnelCurve, 120, 0.75, 24, false);
    
    // Invert faces so we render the INSIDE of the tube
    const tunnelMat = new THREE.MeshStandardMaterial({
      color: 0x5a0b15,
      roughness: 0.45,
      metalness: 0.1,
      side: THREE.BackSide,
      emissive: 0x240206,
      emissiveIntensity: 0.4
    });

    this.arteryTunnel = new THREE.Mesh(tunnelGeo, tunnelMat);
    this.arteryGroup.add(this.arteryTunnel);

    // Calcified Plaque Buildup Deposits (Glowing white/gold minerals inside vessel walls)
    const plaquePositions = [
      { x: 0.25, y: -0.15, z: -4.5, scale: 0.22, agatston: 140 },
      { x: -0.28, y: 0.18, z: -6.8, scale: 0.28, agatston: 280 },
      { x: 0.15, y: -0.25, z: -8.5, scale: 0.35, agatston: 410 },
      { x: -0.20, y: -0.10, z: -9.8, scale: 0.20, agatston: 95 }
    ];

    plaquePositions.forEach((p, idx) => {
      const plaqueGeo = new THREE.DodecahedronGeometry(p.scale, 2);
      const plaqueMat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.2,
        metalness: 0.8,
        emissive: 0xffd15c,
        emissiveIntensity: 1.5
      });
      const mesh = new THREE.Mesh(plaqueGeo, plaqueMat);
      mesh.position.set(p.x, p.y, p.z);
      mesh.userData = { agatston: p.agatston, originalScale: p.scale };
      this.plaqueMeshes.push(mesh);
      this.arteryGroup.add(mesh);

      // Add a concentric CT Scan Target Ring around the plaque
      const ringGeo = new THREE.RingGeometry(p.scale * 1.3, p.scale * 1.5, 32);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x00f2fe,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.7
      });
      const ringMesh = new THREE.Mesh(ringGeo, ringMat);
      ringMesh.position.set(p.x, p.y, p.z + 0.05);
      ringMesh.rotation.x = Math.PI / 2;
      this.arteryGroup.add(ringMesh);
    });

    // Floating Red Blood Cells (Biconcave Discs inside the artery)
    const rbcGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.025, 16);
    const rbcMat = new THREE.MeshStandardMaterial({
      color: 0xcc1122,
      roughness: 0.2,
      metalness: 0.1,
      emissive: 0x550009
    });

    for (let i = 0; i < 40; i++) {
      const rbc = new THREE.Mesh(rbcGeo, rbcMat);
      rbc.position.set(
        (Math.random() - 0.5) * 0.6,
        (Math.random() - 0.5) * 0.6,
        -1 - Math.random() * 12
      );
      rbc.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, 0);
      this.bloodCells.push(rbc);
      this.arteryGroup.add(rbc);
    }

    this.scene.add(this.arteryGroup);
  }

  buildCTScanHUD() {
    // 3D Laser Crosshair Grid Slice Plane
    const gridHelper = new THREE.GridHelper(6, 12, 0x00f2fe, 0x004466);
    gridHelper.position.set(0, 0, 0);
    gridHelper.rotation.x = Math.PI / 2;
    gridHelper.material.transparent = true;
    gridHelper.material.opacity = 0.15;
    this.scanGrid = gridHelper;
    this.scene.add(gridHelper);
  }

  setScrollProgress(progress) {
    this.targetProgress = Math.max(0, Math.min(1, progress));
  }

  updateCameraFlyThrough(delta) {
    // Smooth dampening towards target scroll progress
    this.scrollProgress += (this.targetProgress - this.scrollProgress) * 0.08;
    const p = this.scrollProgress;

    // Cardiac Pulse (Beating Heart animation)
    const time = this.clock.getElapsedTime();
    const pulseFactor = 1.0 + Math.sin(time * 5.0) * 0.035 * (1 - p * 0.7);
    if (this.heartMesh) {
      this.heartMesh.scale.set(pulseFactor, pulseFactor, pulseFactor);
    }

    // SCENE PHASES CAMERA CHOREOGRAPHY
    if (p < 0.25) {
      // Phase 1: Macro Heart view (Rotate around anatomical heart)
      const stageP = p / 0.25;
      this.camera.position.x = Math.sin(stageP * 0.8) * 3;
      this.camera.position.y = 0.2 + stageP * 0.3;
      this.camera.position.z = 7.5 - stageP * 3.5;
      this.camera.lookAt(0, 0, 0);

      this.heartGroup.position.set(0, 0, 0);
      this.heartGroup.rotation.y = time * 0.2 + stageP * 0.5;
      this.arteryGroup.visible = true;
      if (this.scanGrid) this.scanGrid.material.opacity = 0.15;

    } else if (p < 0.60) {
      // Phase 2: Diving towards the LAD Coronary Artery
      const stageP = (p - 0.25) / 0.35;
      this.heartGroup.rotation.y = 0.5 * (1 - stageP);

      // Camera swoops down to surface artery entry point
      this.camera.position.x = THREE.MathUtils.lerp(1.2, 0.3, stageP);
      this.camera.position.y = THREE.MathUtils.lerp(0.5, -0.2, stageP);
      this.camera.position.z = THREE.MathUtils.lerp(4.0, 1.1, stageP);
      this.camera.lookAt(0.3, -0.2, 1.2 - stageP * 2.0);

      if (this.scanGrid) this.scanGrid.material.opacity = 0.3 + stageP * 0.3;

    } else if (p < 0.90) {
      // Phase 3: Plunging Deep Inside the Arterial Lumen (Plaque Inspection)
      const stageP = (p - 0.60) / 0.30;
      
      // Camera travels through internal tunnel coordinates: z = 1.0 -> -11.0
      const currentZ = THREE.MathUtils.lerp(1.0, -11.0, stageP);
      this.camera.position.set(
        Math.sin(stageP * Math.PI * 2) * 0.15,
        Math.cos(stageP * Math.PI) * 0.1,
        currentZ
      );
      this.camera.lookAt(0, 0, currentZ - 2.5);

      // Shimmer Plaque deposits
      this.plaqueMeshes.forEach((mesh, idx) => {
        mesh.rotation.y += 0.02;
        const dist = Math.abs(mesh.position.z - currentZ);
        if (dist < 1.5) {
          mesh.material.emissiveIntensity = 2.5 + Math.sin(time * 10) * 0.8;
          mesh.scale.setScalar(mesh.userData.originalScale * 1.15);
        } else {
          mesh.material.emissiveIntensity = 1.0;
          mesh.scale.setScalar(mesh.userData.originalScale);
        }
      });

      // Move Blood Cells
      this.bloodCells.forEach((rbc) => {
        rbc.rotation.x += 0.02;
        rbc.rotation.y += 0.015;
      });

      if (this.scanGrid) this.scanGrid.position.z = currentZ - 1.0;

    } else {
      // Phase 4: Exiting vessel to clean portal & scheduling
      const stageP = (p - 0.90) / 0.10;
      this.camera.position.z = THREE.MathUtils.lerp(-11.0, -14.5, stageP);
      this.camera.position.y = THREE.MathUtils.lerp(0.0, 0.4, stageP);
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

    if (this.mode === 'webgl') {
      this.updateCameraFlyThrough(delta);
      this.renderer.render(this.scene, this.camera);
    }
  }
}

window.heartJourney = new HeartJourneyRenderer();
