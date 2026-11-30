/**
 * DEAD AIR // 404.0 — Receiver Logic & Web Audio Engine
 * Pure vanilla JS, zero dependencies.
 */

(function () {
  'use strict';

  // --- 1. Path Resolution & Missing Route Readout ---
  const currentPath = (window.location.pathname && window.location.pathname !== '/')
    ? window.location.pathname
    : '/late-night/tape-04';

  const livePathEls = document.querySelectorAll('.live-path-readout, #missing-path-readout, #top-path-readout');
  livePathEls.forEach((el) => {
    if (el) el.textContent = currentPath;
  });

  // --- 2. DOM Element Selectors ---
  const slider = document.getElementById('freq-slider');
  const readout = document.getElementById('freq-readout');
  const needle = document.getElementById('tuner-needle');
  const fragment = document.getElementById('fragment-output');
  const stepDown = document.getElementById('step-down');
  const stepUp = document.getElementById('step-up');
  const rotaryKnob = document.getElementById('rotary-knob');
  const knobWrapper = document.getElementById('rotary-knob-wrapper');
  const carrierStatus = document.getElementById('carrier-lock-status');
  const snrEl = document.getElementById('stat-snr');
  const demodEl = document.getElementById('stat-demod');
  const subsurfaceEl = document.getElementById('stat-subsurface');
  const crtTintEl = document.getElementById('crt-tint-layer');
  const rackChassis = document.getElementById('rack-chassis');
  const glassScale = document.getElementById('glass-scale-container');

  // Sound Toggle Elements
  const soundBtn = document.getElementById('sound-btn');
  const soundLabel = document.getElementById('sound-label');
  const soundLed = document.getElementById('sound-led');

  // Note Logging Elements
  const noteForm = document.getElementById('static-note-form');
  const noteInput = document.getElementById('static-note-input');
  const noteStatus = document.getElementById('static-note-status');

  // Motion Reduction Check
  let motionReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
    motionReduced = e.matches;
    if (slider) updateTuner(parseFloat(slider.value));
  });

  // --- 3. Web Audio Synthesis Architecture ---
  let soundOn = false;
  let audioCtx = null;
  let masterGain = null;
  let noiseNode = null;
  let noiseGain = null;
  let noiseFilter = null;
  let carrierOsc = null;
  let carrierGain = null;
  let capstanOsc = null;
  let capstanGain = null;
  let easterEggAudio = null;
  let easterEggGainNode = null;
  let easterEggOsc1 = null;
  let easterEggOsc2 = null;
  let easterEggPlaying = false;

  function initAudioContext() {
    if (audioCtx) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioCtx();

      // Master output bus with soft limiter
      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.001, audioCtx.currentTime);
      masterGain.gain.linearRampToValueAtTime(0.35, audioCtx.currentTime + 0.4);
      masterGain.connect(audioCtx.destination);

      // Pink/Brown Analog Static Noise Generator (2-second looping buffer)
      const bufferSize = audioCtx.sampleRate * 2;
      const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        // Brown noise filter integration
        output[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = output[i];
        output[i] *= 3.5; // Gain compensation
      }

      noiseNode = audioCtx.createBufferSource();
      noiseNode.buffer = noiseBuffer;
      noiseNode.loop = true;

      // Bandpass tracking filter
      noiseFilter = audioCtx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(450, audioCtx.currentTime);
      noiseFilter.Q.setValueAtTime(1.8, audioCtx.currentTime);

      noiseGain = audioCtx.createGain();
      noiseGain.gain.setValueAtTime(0.12, audioCtx.currentTime);

      noiseNode.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(masterGain);
      noiseNode.start();

      // Carrier Hum (Sine ~80-120Hz modulated by frequency)
      carrierOsc = audioCtx.createOscillator();
      carrierOsc.type = 'sine';
      carrierOsc.frequency.setValueAtTime(94.4, audioCtx.currentTime);

      carrierGain = audioCtx.createGain();
      carrierGain.gain.setValueAtTime(0.04, audioCtx.currentTime);

      carrierOsc.connect(carrierGain);
      carrierGain.connect(masterGain);
      carrierOsc.start();

      // Capstan Motor Flutter (~60Hz tape motor hum)
      capstanOsc = audioCtx.createOscillator();
      capstanOsc.type = 'triangle';
      capstanOsc.frequency.setValueAtTime(58.8, audioCtx.currentTime);

      capstanGain = audioCtx.createGain();
      capstanGain.gain.setValueAtTime(0.025, audioCtx.currentTime);

      capstanOsc.connect(capstanGain);
      capstanGain.connect(masterGain);
      capstanOsc.start();

      // Check and attach optional audio asset /audio/101-3-fragment.mp3 gracefully
      setupEasterEggAudio();
    } catch (err) {
      console.warn('Web Audio initialization deferral:', err);
    }
  }

  function setupEasterEggAudio() {
    if (easterEggAudio) return;
    try {
      fetch('/audio/101-3-fragment.mp3', { method: 'HEAD', cache: 'no-cache' })
        .then((res) => {
          if (res.ok && res.status === 200) {
            easterEggAudio = new Audio('/audio/101-3-fragment.mp3');
            easterEggAudio.loop = true;
            easterEggAudio.preload = 'auto';

            if (audioCtx) {
              try {
                const source = audioCtx.createMediaElementSource(easterEggAudio);
                easterEggGainNode = audioCtx.createGain();
                easterEggGainNode.gain.setValueAtTime(0.0001, audioCtx.currentTime);
                source.connect(easterEggGainNode);
                easterEggGainNode.connect(masterGain);
              } catch (_) {}
            }
          }
        })
        .catch(() => {
          // File missing: seamless fallback to Web Audio synthesizer with zero console errors
          easterEggAudio = null;
        });
    } catch (_) {
      easterEggAudio = null;
    }
  }

  function playTuningTransient(freq) {
    if (!soundOn || !audioCtx) return;
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const now = audioCtx.currentTime;
    const dist = Math.abs(freq - 101.3);

    // Dynamic modulation of continuous static & carrier
    if (noiseFilter) {
      const centerFreq = 300 + (freq - 88.0) * 45;
      noiseFilter.frequency.setTargetAtTime(centerFreq, now, 0.05);
    }
    if (carrierOsc) {
      const pitch = 60 + (freq - 88.0) * 3.5;
      carrierOsc.frequency.setTargetAtTime(pitch, now, 0.05);
    }

    // Tuning notch pip
    const sweep = audioCtx.createOscillator();
    const sweepGain = audioCtx.createGain();
    sweep.type = 'sawtooth';
    sweep.frequency.setValueAtTime(80 + (freq - 88.0) * 12, now);
    sweep.frequency.exponentialRampToValueAtTime(60, now + 0.12);

    sweepGain.gain.setValueAtTime(0.025, now);
    sweepGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    sweep.connect(sweepGain);
    sweepGain.connect(masterGain);
    sweep.start(now);
    sweep.stop(now + 0.15);
  }

  function updateEasterEggTone(freq) {
    if (!soundOn || !audioCtx) return;
    const now = audioCtx.currentTime;
    const dist = Math.abs(freq - 101.3);
    const isAtAnomaly = dist < 0.08;

    if (isAtAnomaly) {
      if (!easterEggPlaying) {
        easterEggPlaying = true;

        // If actual MP3 element is loaded, smoothly ramp volume
        if (easterEggAudio && easterEggGainNode) {
          easterEggAudio.play().catch(() => {});
          easterEggGainNode.gain.cancelScheduledValues(now);
          easterEggGainNode.gain.setValueAtTime(easterEggGainNode.gain.value, now);
          easterEggGainNode.gain.linearRampToValueAtTime(0.65, now + 0.5);
        }

        // Web Audio Synthesizer Fallback: Eerie harmonic chord cluster (528Hz & 396Hz)
        try {
          easterEggOsc1 = audioCtx.createOscillator();
          easterEggOsc2 = audioCtx.createOscillator();
          const chimeGain1 = audioCtx.createGain();
          const chimeGain2 = audioCtx.createGain();

          easterEggOsc1.type = 'sine';
          easterEggOsc1.frequency.setValueAtTime(528, now); // Solfeggio resonant frequency
          easterEggOsc1.frequency.setTargetAtTime(396, now + 0.2, 0.4);

          chimeGain1.gain.setValueAtTime(0.001, now);
          chimeGain1.gain.linearRampToValueAtTime(0.07, now + 0.3);

          easterEggOsc2.type = 'triangle';
          easterEggOsc2.frequency.setValueAtTime(132, now); // Low harmonic sub-octave

          chimeGain2.gain.setValueAtTime(0.001, now);
          chimeGain2.gain.linearRampToValueAtTime(0.04, now + 0.3);

          easterEggOsc1.connect(chimeGain1);
          chimeGain1.connect(masterGain);

          easterEggOsc2.connect(chimeGain2);
          chimeGain2.connect(masterGain);

          easterEggOsc1.start(now);
          easterEggOsc2.start(now);

          easterEggOsc1._gain = chimeGain1;
          easterEggOsc2._gain = chimeGain2;
        } catch (e) {}
      }
    } else {
      if (easterEggPlaying) {
        easterEggPlaying = false;

        // Fade out MP3
        if (easterEggAudio && easterEggGainNode) {
          easterEggGainNode.gain.cancelScheduledValues(now);
          easterEggGainNode.gain.linearRampToValueAtTime(0.0001, now + 0.4);
          setTimeout(() => {
            if (!easterEggPlaying && easterEggAudio) easterEggAudio.pause();
          }, 450);
        }

        // Fade out synth oscillators
        if (easterEggOsc1 && easterEggOsc1._gain) {
          easterEggOsc1._gain.gain.cancelScheduledValues(now);
          easterEggOsc1._gain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
          easterEggOsc1.stop(now + 0.4);
          easterEggOsc1 = null;
        }
        if (easterEggOsc2 && easterEggOsc2._gain) {
          easterEggOsc2._gain.gain.cancelScheduledValues(now);
          easterEggOsc2._gain.gain.linearRampToValueAtTime(0.0001, now + 0.35);
          easterEggOsc2.stop(now + 0.4);
          easterEggOsc2 = null;
        }
      }
    }
  }

  // --- 4. Tuner Logic & Lore State Machine ---
  function updateTuner(value) {
    const freq = Math.min(108.0, Math.max(88.0, parseFloat(value)));
    const fixed = freq.toFixed(1);

    if (slider && slider.value !== fixed) slider.value = fixed;
    if (readout) readout.textContent = fixed;

    // Position needle across 88.0–108.0 MHz range (20.0 MHz span)
    const pct = ((freq - 88.0) / 20.0) * 100;
    if (needle) needle.style.left = `${pct}%`;

    // Rotate rotary knob (360 degrees for 20 MHz = 18 deg / MHz)
    const deg = (freq - 88.0) * 18;
    if (rotaryKnob) {
      rotaryKnob.style.transform = `rotate(${deg}deg)`;
      rotaryKnob.setAttribute('aria-valuenow', fixed);
      rotaryKnob.setAttribute('aria-valuetext', `${fixed} MHz`);
    }

    // Proximity to Anomaly (101.3 MHz)
    const dist = Math.abs(freq - 101.3);
    const proximity = Math.max(0, 1 - dist / 2.5); // 0 to 1

    document.documentElement.style.setProperty('--proximity', proximity.toFixed(3));

    // Dynamic Proximity Flicker & CRT Anomaly Distortion
    if (proximity > 0.15 && !motionReduced) {
      if (rackChassis) {
        rackChassis.classList.add('proximity-flicker');
        if (proximity > 0.6) {
          rackChassis.classList.add('proximity-jitter');
        } else {
          rackChassis.classList.remove('proximity-jitter');
        }
      }
      if (crtTintEl) {
        const cyanAlpha = (proximity * 0.4).toFixed(3);
        const amberAlpha = (proximity * 0.15).toFixed(3);
        crtTintEl.style.background = `radial-gradient(ellipse at 66% 50%, rgba(127, 208, 255, ${cyanAlpha}), rgba(255, 180, 50, ${amberAlpha}) 70%, transparent 100%)`;
        crtTintEl.style.opacity = '1';
      }
      if (glassScale) glassScale.classList.add('proximity-active');
    } else {
      if (rackChassis) {
        rackChassis.classList.remove('proximity-flicker', 'proximity-jitter');
      }
      if (crtTintEl) crtTintEl.style.opacity = '0';
      if (glassScale) glassScale.classList.remove('proximity-active');
    }

    // Lore Fragment, Diagnostics & Carrier States
    if (dist < 0.06) {
      // EXACT EASTER EGG ANOMALY (101.3 MHz)
      if (fragment) {
        fragment.innerHTML = '<span style="color: var(--color-ghost-cyan); font-weight: 600;">[CARRIER LOCK // 101.3 MHz]: Condenser mic open in Booth B. Ambient floorboard resonance and rhythmic tape-head bleed. An operator left their thermos on the mixing console before the midnight sign-off.</span>';
      }
      if (carrierStatus) {
        carrierStatus.textContent = 'CARRIER: LOCKED (GHOST)';
        carrierStatus.className = 'carrier-chip ghost';
      }
      if (snrEl) { snrEl.textContent = '+08.4 dB'; snrEl.className = 'diag-val ghost'; }
      if (demodEl) { demodEl.textContent = 'ROOM MIC // STEREO'; demodEl.className = 'diag-val ghost'; }
      if (subsurfaceEl) { subsurfaceEl.textContent = 'BIOLOGICAL PERSISTENCE'; subsurfaceEl.className = 'diag-val ghost'; }
    } else if (dist <= 0.4) {
      if (fragment) {
        fragment.textContent = '“...harmonic ghosting on channel 2. Heavy transformer hum bleeding through room acoustic foam...”';
      }
      if (carrierStatus) {
        carrierStatus.textContent = 'CARRIER: FLUTTER';
        carrierStatus.className = 'carrier-chip';
      }
      if (snrEl) { snrEl.textContent = '+02.8 dB'; snrEl.className = 'diag-val'; }
      if (demodEl) { demodEl.textContent = 'WFM / CORRUPTED'; demodEl.className = 'diag-val'; }
      if (subsurfaceEl) { subsurfaceEl.textContent = 'ANOMALOUS'; subsurfaceEl.className = 'diag-val alert'; }
    } else if (dist <= 1.2) {
      if (fragment) {
        fragment.textContent = '“...sub-band interference detected. Low frequency carrier drift oscillating near transmitter shed...”';
      }
      if (carrierStatus) {
        carrierStatus.textContent = 'CARRIER: PHASE DRIFT';
        carrierStatus.className = 'carrier-chip';
      }
      if (snrEl) { snrEl.textContent = '-01.4 dB'; snrEl.className = 'diag-val'; }
      if (demodEl) { demodEl.textContent = 'WFM / MONO'; demodEl.className = 'diag-val'; }
      if (subsurfaceEl) { subsurfaceEl.textContent = 'INTERFERENCE'; subsurfaceEl.className = 'diag-val alert'; }
    } else if (Math.abs(freq - 94.4) < 0.06) {
      // 94.4 MHz MARKER
      if (fragment) {
        fragment.textContent = '“...tape transport humming with no reel mounted. Capstan motor running hot at 94.4 MHz. Audio log sign-off logged at 03:41 AM, three hours ahead of current time...”';
      }
      if (carrierStatus) {
        carrierStatus.textContent = 'CARRIER: ACTIVE';
        carrierStatus.className = 'carrier-chip';
      }
      if (snrEl) { snrEl.textContent = '-03.1 dB'; snrEl.className = 'diag-val'; }
      if (demodEl) { demodEl.textContent = 'WFM / MONO'; demodEl.className = 'diag-val'; }
      if (subsurfaceEl) { subsurfaceEl.textContent = 'DETECTED'; subsurfaceEl.className = 'diag-val alert'; }
    } else if (freq < 91.0) {
      if (fragment) {
        fragment.textContent = `“...${fixed} MHz... low-band static and tape hiss. Rain washing against the exterior transmission tower.”`;
      }
      if (carrierStatus) {
        carrierStatus.textContent = 'CARRIER: WEAK';
        carrierStatus.className = 'carrier-chip';
      }
      if (snrEl) { snrEl.textContent = '-18.5 dB'; snrEl.className = 'diag-val'; }
      if (demodEl) { demodEl.textContent = 'WFM / MONO'; demodEl.className = 'diag-val'; }
      if (subsurfaceEl) { subsurfaceEl.textContent = 'MINIMAL'; subsurfaceEl.className = 'diag-val'; }
    } else if (freq > 105.0) {
      if (fragment) {
        fragment.textContent = `“...${fixed} MHz... high-band flutter. Distant tone beacon repeating an unanswered callsign.”`;
      }
      if (carrierStatus) {
        carrierStatus.textContent = 'CARRIER: DRIFT';
        carrierStatus.className = 'carrier-chip';
      }
      if (snrEl) { snrEl.textContent = '-16.2 dB'; snrEl.className = 'diag-val'; }
      if (demodEl) { demodEl.textContent = 'WFM / MONO'; demodEl.className = 'diag-val'; }
      if (subsurfaceEl) { subsurfaceEl.textContent = 'DETECTED'; subsurfaceEl.className = 'diag-val alert'; }
    } else {
      if (fragment) {
        fragment.textContent = `“...${fixed} MHz... empty carrier hum. Needle vibration confirms voltage, but no operator voice responds.”`;
      }
      if (carrierStatus) {
        carrierStatus.textContent = 'CARRIER: OPEN';
        carrierStatus.className = 'carrier-chip';
      }
      if (snrEl) { snrEl.textContent = '-11.2 dB'; snrEl.className = 'diag-val'; }
      if (demodEl) { demodEl.textContent = 'WFM / MONO'; demodEl.className = 'diag-val'; }
      if (subsurfaceEl) { subsurfaceEl.textContent = 'DETECTED'; subsurfaceEl.className = 'diag-val alert'; }
    }

    // Audio adjustments
    playTuningTransient(freq);
    updateEasterEggTone(freq);
  }

  // --- 5. Interactive Event Listeners ---
  if (slider) {
    slider.addEventListener('input', (e) => {
      updateTuner(e.target.value);
    });
  }

  if (stepDown) {
    stepDown.addEventListener('click', () => {
      const current = parseFloat(slider ? slider.value : '94.4');
      updateTuner(current - 0.1);
    });
  }

  if (stepUp) {
    stepUp.addEventListener('click', () => {
      const current = parseFloat(slider ? slider.value : '94.4');
      updateTuner(current + 0.1);
    });
  }

  // Rotary Knob Drag & Click Controls
  if (knobWrapper && rotaryKnob) {
    let isDragging = false;
    let startY = 0;
    let startX = 0;

    const startDrag = (clientX, clientY) => {
      isDragging = true;
      startY = clientY;
      startX = clientX;
    };

    const moveDrag = (clientX, clientY) => {
      if (!isDragging) return;
      const deltaY = startY - clientY;
      const deltaX = clientX - startX;
      const delta = Math.abs(deltaY) > Math.abs(deltaX) ? deltaY : deltaX;

      if (Math.abs(delta) >= 4) {
        const step = delta > 0 ? 0.1 : -0.1;
        const current = parseFloat(slider ? slider.value : '94.4');
        updateTuner(current + step);
        startY = clientY;
        startX = clientX;
      }
    };

    const stopDrag = () => {
      isDragging = false;
    };

    // Pointer events (unifies desktop mouse and mobile touch!)
    knobWrapper.addEventListener('pointerdown', (e) => {
      startDrag(e.clientX, e.clientY);
      knobWrapper.setPointerCapture(e.pointerId);
      e.preventDefault();
    });

    knobWrapper.addEventListener('pointermove', (e) => {
      moveDrag(e.clientX, e.clientY);
    });

    knobWrapper.addEventListener('pointerup', (e) => {
      stopDrag();
      try { knobWrapper.releasePointerCapture(e.pointerId); } catch (_) {}
    });

    knobWrapper.addEventListener('pointercancel', stopDrag);

    // Rotary Knob Keyboard Accessibility
    rotaryKnob.addEventListener('keydown', (e) => {
      const current = parseFloat(slider ? slider.value : '94.4');
      if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        e.preventDefault();
        updateTuner(current + 0.1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        e.preventDefault();
        updateTuner(current - 0.1);
      } else if (e.key === 'PageUp') {
        e.preventDefault();
        updateTuner(current + 1.0);
      } else if (e.key === 'PageDown') {
        e.preventDefault();
        updateTuner(current - 1.0);
      } else if (e.key === 'Home') {
        e.preventDefault();
        updateTuner(88.0);
      } else if (e.key === 'End') {
        e.preventDefault();
        updateTuner(108.0);
      }
    });

    // Rotary Knob Click / Shift-click / Context-menu
    rotaryKnob.addEventListener('click', (e) => {
      const current = parseFloat(slider ? slider.value : '94.4');
      const step = (e.shiftKey || e.altKey) ? -0.2 : 0.2;
      updateTuner(current + step);
    });

    rotaryKnob.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      const current = parseFloat(slider ? slider.value : '94.4');
      updateTuner(current - 0.2);
    });
  }

  // Sound Toggle Control
  if (soundBtn) {
    soundBtn.addEventListener('click', () => {
      soundOn = !soundOn;
      soundBtn.setAttribute('aria-pressed', soundOn ? 'true' : 'false');
      if (soundLabel) soundLabel.textContent = soundOn ? 'SOUND: ON' : 'SOUND: OFF';

      if (soundOn) {
        initAudioContext();
        if (audioCtx && audioCtx.state === 'suspended') {
          audioCtx.resume();
        }
        if (slider) updateTuner(parseFloat(slider.value));
      } else {
        if (audioCtx && masterGain) {
          masterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
        }
        if (easterEggAudio) {
          easterEggAudio.pause();
        }
      }
    });
  }

  // --- 6. Local Storage Static Logging ---
  if (noteForm && noteInput) {
    const saved = localStorage.getItem('foxus_404_note');
    if (saved && noteStatus) {
      noteStatus.textContent = `LAST LOGGED: "${saved}"`;
    }

    noteForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = noteInput.value.trim();
      if (!val) return;

      const timeStr = new Date().toISOString().substring(11, 19);
      const logEntry = `[${timeStr}] ${val}`;
      localStorage.setItem('foxus_404_note', logEntry);

      if (noteStatus) {
        noteStatus.textContent = `LOGGED TO TAPE: "${val}"`;
      }
      noteInput.value = '';

      if (soundOn && audioCtx) {
        playTuningTransient(parseFloat(slider ? slider.value : '94.4'));
      }
    });
  }

  // --- 7. Lightweight Procedural Analog Noise Canvas ---
  const canvas = document.getElementById('noise-canvas');
  if (canvas && !motionReduced) {
    const ctx = canvas.getContext('2d', { alpha: true });
    let animId = null;
    let lastDraw = 0;
    const fpsInterval = 1000 / 18; // 18 fps for authentic vintage film grain with virtually 0% CPU

    const resize = () => {
      canvas.width = Math.min(window.innerWidth, 320);
      canvas.height = Math.min(window.innerHeight, 240);
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const imgData = ctx.createImageData(canvas.width, canvas.height);
    const buf = new Uint32Array(imgData.data.buffer);

    const renderNoise = (timestamp) => {
      if (motionReduced || document.hidden) {
        animId = requestAnimationFrame(renderNoise);
        return;
      }

      if (timestamp - lastDraw >= fpsInterval) {
        lastDraw = timestamp;
        const len = buf.length;
        for (let i = 0; i < len; i++) {
          if (Math.random() < 0.12) {
            // Analog white/grey noise spark
            const grey = (Math.random() * 200) | 0;
            buf[i] = (180 << 24) | (grey << 16) | (grey << 8) | grey;
          } else {
            buf[i] = 0;
          }
        }
        ctx.putImageData(imgData, 0, 0);
      }
      animId = requestAnimationFrame(renderNoise);
    };

    animId = requestAnimationFrame(renderNoise);

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && animId) {
        cancelAnimationFrame(animId);
        animId = null;
      } else if (!document.hidden && !animId) {
        animId = requestAnimationFrame(renderNoise);
      }
    });
  }

  // --- 8. Initial Tuner Setup (Default: 94.4 MHz) ---
  if (slider) {
    updateTuner(slider.value || 94.4);
  }
})();
