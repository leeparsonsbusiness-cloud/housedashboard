/**
 * CalciumScan Interactive Appointment Scheduler Module
 */
class BookingManager {
  constructor() {
    this.currentStep = 1;
    this.selectedLocation = 'Beverly Hills Advanced Cardiac CT';
    this.selectedDate = 'Today (Sep 02)';
    this.selectedTime = '09:00 AM';

    this.steps = [
      document.getElementById('booking-step-1'),
      document.getElementById('booking-step-2'),
      document.getElementById('patient-booking-form')
    ];

    this.tabIndicators = document.querySelectorAll('.booking-step-tab');
    this.nextBtns = document.querySelectorAll('.btn-next-step');
    this.prevBtns = document.querySelectorAll('.btn-prev-step');
    this.locationSearch = document.getElementById('location-search-input');
    this.locationCards = document.querySelectorAll('.location-card');
    this.datePills = document.querySelectorAll('.date-pill');
    this.timeSlots = document.querySelectorAll('.time-slot-btn');
    
    // Modal
    this.successModal = document.getElementById('booking-success-modal');
    this.closeModalBtn = document.getElementById('close-modal-btn');
    this.modalDateDisplay = document.getElementById('modal-date-display');
    this.modalLocDisplay = document.getElementById('modal-loc-display');
  }

  init() {
    // 1. Next & Prev Navigation
    this.nextBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextStep = parseInt(btn.getAttribute('data-next'), 10);
        this.goToStep(nextStep);
      });
    });

    this.prevBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const prevStep = parseInt(btn.getAttribute('data-prev'), 10);
        this.goToStep(prevStep);
      });
    });

    // 2. Location Search Filter
    if (this.locationSearch) {
      this.locationSearch.addEventListener('input', (e) => {
        const query = e.target.value.toLowerCase().trim();
        this.locationCards.forEach((card) => {
          const text = card.textContent.toLowerCase();
          if (text.includes(query)) {
            card.style.display = 'block';
          } else {
            card.style.display = 'none';
          }
        });
      });
    }

    // 3. Location Selection
    this.locationCards.forEach((card) => {
      card.addEventListener('click', () => {
        this.locationCards.forEach((c) => c.classList.remove('selected'));
        card.classList.add('selected');
        const radio = card.querySelector('input[type="radio"]');
        if (radio) radio.checked = true;
        
        const locName = card.querySelector('.font-bold');
        if (locName) this.selectedLocation = locName.textContent.trim();
      });
    });

    // 4. Date Selection
    this.datePills.forEach((pill) => {
      pill.addEventListener('click', () => {
        this.datePills.forEach((p) => {
          p.classList.remove('selected', 'bg-brand-cyan/20', 'border-brand-cyan');
          p.classList.add('bg-white/5', 'border-white/10');
        });
        pill.classList.remove('bg-white/5', 'border-white/10');
        pill.classList.add('selected', 'bg-brand-cyan/20', 'border-brand-cyan');
        this.selectedDate = pill.getAttribute('data-date') || pill.textContent.trim();
      });
    });

    // 5. Time Slot Selection
    this.timeSlots.forEach((slot) => {
      slot.addEventListener('click', () => {
        this.timeSlots.forEach((s) => {
          s.className = 'time-slot-btn py-2.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-slate-200 text-xs font-mono';
        });
        slot.className = 'time-slot-btn selected py-2.5 rounded-lg bg-brand-cyan text-black font-bold text-xs font-mono shadow-lg shadow-brand-cyan/30';
        this.selectedTime = slot.getAttribute('data-time') || slot.textContent.trim();
      });
    });

    // 6. Form Submission
    const form = document.getElementById('patient-booking-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        this.showSuccessModal();
      });
    }

    // 7. Close Modal
    if (this.closeModalBtn) {
      this.closeModalBtn.addEventListener('click', () => {
        this.hideSuccessModal();
      });
    }
  }

  goToStep(stepNum) {
    this.currentStep = stepNum;

    // Toggle panels
    this.steps.forEach((panel, idx) => {
      if (!panel) return;
      if (idx + 1 === stepNum) {
        panel.classList.remove('hidden');
      } else {
        panel.classList.add('hidden');
      }
    });

    // Update Tab UI
    this.tabIndicators.forEach((tab) => {
      const tabStep = parseInt(tab.getAttribute('data-step'), 10);
      const circle = tab.querySelector('span:first-child');
      if (tabStep === stepNum) {
        tab.classList.add('active-tab');
        tab.classList.remove('text-slate-400');
        if (circle) {
          circle.className = 'w-6 h-6 rounded-full bg-brand-cyan text-black font-bold flex items-center justify-center';
        }
      } else if (tabStep < stepNum) {
        tab.classList.remove('active-tab', 'text-slate-400');
        tab.classList.add('text-brand-emerald');
        if (circle) {
          circle.className = 'w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500 font-bold flex items-center justify-center';
        }
      } else {
        tab.classList.remove('active-tab', 'text-brand-emerald');
        tab.classList.add('text-slate-400');
        if (circle) {
          circle.className = 'w-6 h-6 rounded-full bg-white/10 text-white font-bold flex items-center justify-center';
        }
      }
    });
  }

  showSuccessModal() {
    if (this.modalDateDisplay) {
      this.modalDateDisplay.textContent = `${this.selectedDate} at ${this.selectedTime}`;
    }
    if (this.modalLocDisplay) {
      this.modalLocDisplay.textContent = this.selectedLocation;
    }
    if (this.successModal) {
      this.successModal.classList.remove('hidden');
      setTimeout(() => {
        this.successModal.classList.remove('opacity-0');
      }, 10);
    }
  }

  hideSuccessModal() {
    if (this.successModal) {
      this.successModal.classList.add('opacity-0');
      setTimeout(() => {
        this.successModal.classList.add('hidden');
      }, 300);
    }
  }
}

window.bookingManager = new BookingManager();
