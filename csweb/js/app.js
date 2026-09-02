/**
 * Main Application Orchestrator for CalciumScan.com
 */
document.addEventListener('DOMContentLoaded', () => {
  console.log('Initializing CalciumScan.com 3D Scrollytelling Experience...');

  // 1. Initialize 3D Heart Visual Renderer
  if (window.heartJourney) {
    window.heartJourney.init();
  }

  // 2. Initialize Scrollytelling Timeline & HUD
  if (window.scrollyEngine) {
    window.scrollyEngine.init();
  }

  // 3. Initialize Booking & Scheduler
  if (window.bookingManager) {
    window.bookingManager.init();
  }

  // 4. Sound Engine UI Toggle
  const soundBtn = document.getElementById('sound-toggle-btn');
  const soundLabel = document.getElementById('sound-label');
  const soundIcon = document.getElementById('sound-icon');

  if (soundBtn && window.heartSound) {
    soundBtn.addEventListener('click', () => {
      const active = window.heartSound.toggle();
      if (active) {
        soundLabel.textContent = 'Sound: On';
        soundBtn.classList.add('bg-brand-cyan/20', 'border-brand-cyan');
        soundIcon.setAttribute('data-lucide', 'volume-2');
      } else {
        soundLabel.textContent = 'Sound: Off';
        soundBtn.classList.remove('bg-brand-cyan/20', 'border-brand-cyan');
        soundIcon.setAttribute('data-lucide', 'volume-x');
      }
      if (window.lucide) lucide.createIcons();
    });
  }

  // 5. Engine / AI Visuals Modal
  const engineModalBtn = document.getElementById('engine-modal-btn');
  const engineModal = document.getElementById('engine-modal');
  const closeEngineModal = document.getElementById('close-engine-modal');
  const confirmEngineBtn = document.getElementById('confirm-engine-btn');
  const setModeWebgl = document.getElementById('set-mode-webgl');
  const setModeSequence = document.getElementById('set-mode-sequence');

  if (engineModalBtn && engineModal) {
    engineModalBtn.addEventListener('click', () => {
      engineModal.classList.remove('hidden');
      setTimeout(() => engineModal.classList.remove('opacity-0'), 10);
    });

    const hideModal = () => {
      engineModal.classList.add('opacity-0');
      setTimeout(() => engineModal.classList.add('hidden'), 300);
    };

    if (closeEngineModal) closeEngineModal.addEventListener('click', hideModal);
    if (confirmEngineBtn) confirmEngineBtn.addEventListener('click', hideModal);

    if (setModeWebgl && setModeSequence) {
      setModeWebgl.addEventListener('click', () => {
        setModeWebgl.className = 'p-4 rounded-2xl bg-brand-cyan/15 border-2 border-brand-cyan text-left transition-all';
        setModeSequence.className = 'p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/15 text-left transition-all';
        if (window.heartJourney) window.heartJourney.mode = 'webgl';
        document.getElementById('heart-canvas').classList.remove('hidden');
        document.getElementById('sequence-canvas').classList.add('hidden');
      });

      setModeSequence.addEventListener('click', () => {
        setModeSequence.className = 'p-4 rounded-2xl bg-brand-amber/15 border-2 border-brand-amber text-left transition-all';
        setModeWebgl.className = 'p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/15 text-left transition-all';
        if (window.heartJourney) window.heartJourney.mode = 'sequence';
        // When user switches to sequence, show instruction notification
        console.log('Switched to Sequence scrubber mode. Drop WebP frames into /assets/frames to load custom Runway/Higgsfield render.');
      });
    }
  }

  // 6. Header backdrop change on scroll
  const header = document.getElementById('main-header');
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      header.classList.add('bg-brand-dark/95', 'shadow-2xl');
      header.classList.remove('bg-brand-dark/70');
    } else {
      header.classList.add('bg-brand-dark/70');
      header.classList.remove('bg-brand-dark/95', 'shadow-2xl');
    }
  });
});
