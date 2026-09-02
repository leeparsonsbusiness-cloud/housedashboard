/**
 * CalciumScan GSAP ScrollTrigger & Scrollytelling Choreography
 */
class ScrollytellingEngine {
  constructor() {
    this.cards = [
      document.getElementById('story-card-1'),
      document.getElementById('story-card-2'),
      document.getElementById('story-card-3'),
      document.getElementById('story-card-4')
    ];

    this.hudDepth = document.getElementById('hud-depth-val');
    this.hudBpm = document.getElementById('hud-bpm-val');
    this.hudScore = document.getElementById('hud-score-display');
    this.hudScrollFill = document.getElementById('hud-scroll-bar');
    this.hudScrollPercent = document.getElementById('hud-scroll-percent');
    this.scrollHint = document.getElementById('scroll-hint');
    this.navStepBtns = document.querySelectorAll('.nav-step-btn');

    this.ecgCanvas = document.getElementById('ecg-canvas');
    this.ecgCtx = this.ecgCanvas ? this.ecgCanvas.getContext('2d') : null;
    this.ecgOffset = 0;
  }

  init() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
      console.warn('GSAP or ScrollTrigger not loaded');
      return;
    }

    gsap.registerPlugin(ScrollTrigger);

    // Setup main scroll trigger timeline on the scroll track
    ScrollTrigger.create({
      trigger: '#scrolly-container',
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.3,
      onUpdate: (self) => {
        const progress = self.progress;
        
        // Pass progress to 3D Heart Renderer
        if (window.heartJourney) {
          window.heartJourney.setScrollProgress(progress);
        }

        // Update HUD & Cards
        this.updateHUD(progress);
        this.updateActiveCard(progress);
        this.updateNavSteps(progress);
      }
    });

    // Navigation Jump Click Handlers
    this.navStepBtns.forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const target = btn.getAttribute('data-target');
        let targetRatio = 0.05;
        if (target === 'stage-2') targetRatio = 0.35;
        if (target === 'stage-3') targetRatio = 0.65;
        if (target === 'stage-4') targetRatio = 0.85;

        const container = document.getElementById('scrolly-container');
        const totalHeight = container.offsetHeight - window.innerHeight;
        window.scrollTo({
          top: container.offsetTop + (totalHeight * targetRatio),
          behavior: 'smooth'
        });
      });
    });

    // Start Live ECG Waveform Loop
    this.startECGMonitor();
  }

  updateActiveCard(p) {
    // Hide scroll hint once user starts scrolling
    if (p > 0.04 && this.scrollHint) {
      this.scrollHint.style.opacity = '0';
      this.scrollHint.style.pointerEvents = 'none';
    } else if (this.scrollHint) {
      this.scrollHint.style.opacity = '1';
    }

    // Card 1: 0% - 22%
    if (p >= 0 && p < 0.22) {
      this.setCardState(0);
    } 
    // Card 2: 25% - 50%
    else if (p >= 0.25 && p < 0.52) {
      this.setCardState(1);
    } 
    // Card 3: 54% - 74%
    else if (p >= 0.54 && p < 0.76) {
      this.setCardState(2);
    } 
    // Card 4: 78% - 94%
    else if (p >= 0.78 && p < 0.95) {
      this.setCardState(3);
    } 
    // Transitioning to Booking Page (95%+)
    else {
      this.setCardState(-1); // all inactive
    }
  }

  setCardState(activeIndex) {
    this.cards.forEach((card, idx) => {
      if (!card) return;
      if (idx === activeIndex) {
        card.classList.add('active');
        card.classList.remove('inactive');
      } else {
        card.classList.remove('active');
        card.classList.add('inactive');
      }
    });
  }

  updateHUD(p) {
    // 1. Scroll percentage and bar
    const percentInt = Math.round(p * 100);
    if (this.hudScrollPercent) this.hudScrollPercent.textContent = `${percentInt}%`;
    if (this.hudScrollFill) this.hudScrollFill.style.height = `${percentInt}%`;

    // 2. Depth Gauge & Agatston Score Readout
    if (p < 0.25) {
      if (this.hudDepth) this.hudDepth.textContent = '0.0 mm (MACRO ANATOMY)';
      if (this.hudBpm) this.hudBpm.textContent = '68';
      if (this.hudScore) {
        this.hudScore.textContent = 'SCANNING HEART SURFACE...';
        this.hudScore.className = 'font-bold text-brand-cyan';
      }
      if (window.heartSound) window.heartSound.setBpm(68);
    } else if (p < 0.60) {
      const depthVal = ((p - 0.25) / 0.35 * 4.5).toFixed(1);
      if (this.hudDepth) this.hudDepth.textContent = `${depthVal} mm (LAD CORONARY)`;
      if (this.hudBpm) this.hudBpm.textContent = '74';
      if (this.hudScore) {
        this.hudScore.textContent = 'ANALYZING ARTERIAL WALLS...';
        this.hudScore.className = 'font-bold text-brand-cyan';
      }
      if (window.heartSound) window.heartSound.setBpm(74);
    } else if (p < 0.90) {
      const depthVal = (4.5 + (p - 0.60) / 0.30 * 8.0).toFixed(1);
      if (this.hudDepth) this.hudDepth.textContent = `${depthVal} mm (LUMEN CALCIFICATION)`;
      if (this.hudBpm) this.hudBpm.textContent = '82';
      if (this.hudScore) {
        this.hudScore.textContent = 'CALCIUM DETECTED (AGATSTON: 140-280)';
        this.hudScore.className = 'font-bold text-brand-amber animate-pulse';
      }
      if (window.heartSound) window.heartSound.setBpm(82);
    } else {
      if (this.hudDepth) this.hudDepth.textContent = '14.0 mm (CLINICAL PORTAL)';
      if (this.hudBpm) this.hudBpm.textContent = '64';
      if (this.hudScore) {
        this.hudScore.textContent = 'DESTINATION: DIRECT SCHEDULING';
        this.hudScore.className = 'font-bold text-brand-emerald';
      }
      if (window.heartSound) window.heartSound.setBpm(64);
    }
  }

  updateNavSteps(p) {
    this.navStepBtns.forEach((btn, idx) => {
      let isActive = false;
      if (idx === 0 && p < 0.25) isActive = true;
      if (idx === 1 && p >= 0.25 && p < 0.60) isActive = true;
      if (idx === 2 && p >= 0.60 && p < 0.80) isActive = true;
      if (idx === 3 && p >= 0.80 && p < 0.95) isActive = true;

      if (isActive) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  }

  startECGMonitor() {
    if (!this.ecgCtx) return;

    const ctx = this.ecgCtx;
    const w = this.ecgCanvas.width;
    const h = this.ecgCanvas.height;

    const draw = () => {
      requestAnimationFrame(draw);
      ctx.clearRect(0, 0, w, h);

      // Subtle grid
      ctx.strokeStyle = 'rgba(0, 242, 254, 0.15)';
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      for (let x = 0; x < w; x += 15) {
        ctx.moveTo(x, 0); ctx.lineTo(x, h);
      }
      for (let y = 0; y < h; y += 10) {
        ctx.moveTo(0, y); ctx.lineTo(w, y);
      }
      ctx.stroke();

      // ECG Waveform Path
      ctx.strokeStyle = '#00f2fe';
      ctx.lineWidth = 1.5;
      ctx.beginPath();

      this.ecgOffset = (this.ecgOffset + 1.2) % 100;

      for (let x = 0; x < w; x++) {
        const t = (x + this.ecgOffset) % 100;
        let y = h / 2;

        // P Wave
        if (t > 20 && t < 30) {
          y -= Math.sin((t - 20) / 10 * Math.PI) * 3;
        }
        // Q Wave
        else if (t >= 35 && t < 38) {
          y += 2;
        }
        // R Spike
        else if (t >= 38 && t < 44) {
          y -= 11;
        }
        // S Wave
        else if (t >= 44 && t < 48) {
          y += 4;
        }
        // T Wave
        else if (t > 55 && t < 70) {
          y -= Math.sin((t - 55) / 15 * Math.PI) * 4.5;
        }

        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    draw();
  }
}

window.scrollyEngine = new ScrollytellingEngine();
