/**
 * DEAD AIR // 404.0 — FILE 04-A: "The Last Transmission"
 * Receiver Logic, Tactile VFO Tuning & Web Audio Carrier Synthesis
 */

(function () {
  'use strict';

  // --- 1. Path Resolution & Missing Route Readout ---
  const currentPath = (window.location.pathname && window.location.pathname !== '/')
    ? window.location.pathname
    : '/missing-route';

  const livePathEls = document.querySelectorAll('.live-path-readout, #missing-path-readout, #header-path-readout');
  livePathEls.forEach((el) => {
    if (el && !el.textContent.includes('STATION DIRECTORY')) {
      el.textContent = currentPath;
    }
  });

  // --- 2. DOM Elements ---
  const slider = document.getElementById('freq-slider');
  const readout = document.getElementById('freq-readout');
  const needle = document.getElementById('tuner-needle');
  const fragment = document.getElementById('fragment-output');
  const fragmentSourceTag = document.getElementById('fragment-source-tag');
  const stepDown = document.getElementById('step-down');
  const stepUp = document.getElementById('step-up');
  const rotaryKnob = document.getElementById('rotary-knob');
  const knobWrapper = document.getElementById('rotary-knob-wrapper');
  const dialPip = document.getElementById('dial-pip');
  const carrierStatus = document.getElementById('carrier-lock-status');
  const rackChassis = document.getElementById('rack-chassis');

  // Sound Controls
  const soundBtn = document.getElementById('sound-btn');
  const soundLabel = document.getElementById('sound-label');
  const soundLed = document.getElementById('sound-led');

  // Static Note Logging
  const noteForm = document.getElementById('static-note-form');
  const noteInput = document.getElementById('static-note-input');
  const noteStatus = document.getElementById('static-note-status');

  // Reduced Motion Detection
  let motionReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
    motionReduced = e.matches;
    if (slider) updateTuner(parseFloat(slider.value));
  });

  // --- 3. Silent-by-Default Web Audio Synthesis Architecture ---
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
  let mp3Checked = false;

  function initAudioContext() {
    if (audioCtx) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioCtx();

      masterGain = audioCtx.createGain();
      masterGain.gain.setValueAtTime(0.0001, audioCtx.currentTime);
      masterGain.gain.linearRampToValueAtTime(0.3, audioCtx.currentTime + 0.35);
      masterGain.connect(audioCtx.destination);

      // Pink/Brown Ambient Radio Static (2-second looping buffer)
      const bufferSize = audioCtx.sampleRate * 2;
      const noiseBuffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
      const output = noiseBuffer.getChannelData(0);
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        output[i] = (lastOut + (0.02 * white)) / 1.02;
        lastOut = output[i];
        output[i] *= 3.0;
      }

      noiseNode = audioCtx.createBufferSource();
      noiseNode.buffer = noiseBuffer;
      noiseNode.loop = true;

      noiseFilter = audioCtx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(420, audioCtx.currentTime);
      noiseFilter.Q.setValueAtTime(1.6, audioCtx.currentTime);

      noiseGain = audioCtx.createGain();
      noiseGain.gain.setValueAtTime(0.09, audioCtx.currentTime);

      noiseNode.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(masterGain);
      noiseNode.start();

      // Gentle Coastal Carrier Hum (Sine ~80-110 Hz)
      carrierOsc = audioCtx.createOscillator();
      carrierOsc.type = 'sine';
      carrierOsc.frequency.setValueAtTime(94.4, audioCtx.currentTime);

      carrierGain = audioCtx.createGain();
      carrierGain.gain.setValueAtTime(0.035, audioCtx.currentTime);

      carrierOsc.connect(carrierGain);
      carrierGain.connect(masterGain);
      carrierOsc.start();

      // Tape Capstan Motor Hum (~58 Hz)
      capstanOsc = audioCtx.createOscillator();
      capstanOsc.type = 'triangle';
      capstanOsc.frequency.setValueAtTime(58.4, audioCtx.currentTime);

      capstanGain = audioCtx.createGain();
      capstanGain.gain.setValueAtTime(0.02, audioCtx.currentTime);

      capstanOsc.connect(capstanGain);
      capstanGain.connect(masterGain);
      capstanOsc.start();

      // Check for optional MP3 asset gracefully
      setupEasterEggAudio();
    } catch (_) {
      // Audio deferral without console pollution
    }
  }

  function setupEasterEggAudio() {
    if (mp3Checked) return;
    mp3Checked = true;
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
    if (noiseFilter) {
      const center = 280 + (freq - 88.0) * 40;
      noiseFilter.frequency.setTargetAtTime(center, now, 0.06);
    }
    if (carrierOsc) {
      const pitch = 65 + (freq - 88.0) * 3.2;
      carrierOsc.frequency.setTargetAtTime(pitch, now, 0.06);
    }

    const pip = audioCtx.createOscillator();
    const pipGain = audioCtx.createGain();
    pip.type = 'sawtooth';
    pip.frequency.setValueAtTime(75 + (freq - 88.0) * 10, now);
    pip.frequency.exponentialRampToValueAtTime(55, now + 0.12);

    pipGain.gain.setValueAtTime(0.02, now);
    pipGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

    pip.connect(pipGain);
    pipGain.connect(masterGain);
    pip.start(now);
    pip.stop(now + 0.14);
  }

  function updateEasterEggTone(freq) {
    if (!soundOn || !audioCtx) return;
    const now = audioCtx.currentTime;
    const dist = Math.abs(freq - 101.3);
    const isAtAnomaly = dist < 0.08;

    if (isAtAnomaly) {
      if (!easterEggPlaying) {
        easterEggPlaying = true;

        if (easterEggAudio && easterEggGainNode) {
          easterEggAudio.play().catch(() => {});
          easterEggGainNode.gain.cancelScheduledValues(now);
          easterEggGainNode.gain.setValueAtTime(easterEggGainNode.gain.value, now);
          easterEggGainNode.gain.linearRampToValueAtTime(0.6, now + 0.4);
        }

        // Web Audio Synthesizer Fallback: Eerie harmonic chord cluster (528 Hz & 396 Hz)
        try {
          easterEggOsc1 = audioCtx.createOscillator();
          easterEggOsc2 = audioCtx.createOscillator();
          const chimeGain1 = audioCtx.createGain();
          const chimeGain2 = audioCtx.createGain();

          easterEggOsc1.type = 'sine';
          easterEggOsc1.frequency.setValueAtTime(528, now);
          easterEggOsc1.frequency.setTargetAtTime(396, now + 0.15, 0.35);

          chimeGain1.gain.setValueAtTime(0.001, now);
          chimeGain1.gain.linearRampToValueAtTime(0.065, now + 0.3);

          easterEggOsc2.type = 'triangle';
          easterEggOsc2.frequency.setValueAtTime(132, now);

          chimeGain2.gain.setValueAtTime(0.001, now);
          chimeGain2.gain.linearRampToValueAtTime(0.035, now + 0.3);

          easterEggOsc1.connect(chimeGain1);
          chimeGain1.connect(masterGain);
          easterEggOsc2.connect(chimeGain2);
          chimeGain2.connect(masterGain);

          easterEggOsc1.start(now);
          easterEggOsc2.start(now);

          easterEggOsc1._gain = chimeGain1;
          easterEggOsc2._gain = chimeGain2;
        } catch (_) {}
      }
    } else {
      if (easterEggPlaying) {
        easterEggPlaying = false;

        if (easterEggAudio && easterEggGainNode) {
          easterEggGainNode.gain.cancelScheduledValues(now);
          easterEggGainNode.gain.linearRampToValueAtTime(0.0001, now + 0.35);
          setTimeout(() => {
            if (!easterEggPlaying && easterEggAudio) easterEggAudio.pause();
          }, 400);
        }

        if (easterEggOsc1 && easterEggOsc1._gain) {
          easterEggOsc1._gain.gain.cancelScheduledValues(now);
          easterEggOsc1._gain.gain.linearRampToValueAtTime(0.0001, now + 0.3);
          easterEggOsc1.stop(now + 0.35);
          easterEggOsc1 = null;
        }
        if (easterEggOsc2 && easterEggOsc2._gain) {
          easterEggOsc2._gain.gain.cancelScheduledValues(now);
          easterEggOsc2._gain.gain.linearRampToValueAtTime(0.0001, now + 0.3);
          easterEggOsc2.stop(now + 0.35);
          easterEggOsc2 = null;
        }
      }
    }
  }

  // --- 4. Tuner Logic & The Night Operator's Last Log ---
  function updateTuner(value) {
    const freq = Math.min(108.0, Math.max(88.0, parseFloat(value)));
    const fixed = freq.toFixed(1);

    if (slider && slider.value !== fixed) slider.value = fixed;
    if (readout) readout.textContent = fixed;

    // Position needle across 88.0–108.0 MHz (20 MHz delta)
    const pct = ((freq - 88.0) / 20.0) * 100;
    if (needle) needle.style.left = `${pct}%`;

    // Rotate rotary knob (18 degrees per MHz)
    const deg = (freq - 88.0) * 18;
    if (rotaryKnob) {
      rotaryKnob.style.transform = `rotate(${deg}deg)`;
      rotaryKnob.setAttribute('aria-valuenow', fixed);
      rotaryKnob.setAttribute('aria-valuetext', `${fixed} MHz`);
    }

    // Distance to 101.3 MHz Easter Egg
    const dist = Math.abs(freq - 101.3);

    // Subtle CRT voltage drift
    if (dist <= 1.2 && !motionReduced) {
      if (rackChassis) rackChassis.classList.add('voltage-drift-active');
    } else {
      if (rackChassis) rackChassis.classList.remove('voltage-drift-active');
    }

    // Storytelling & Log Fragments
    if (dist < 0.08) {
      // 101.3 MHz EASTER EGG (Phosphor Green #9dff7a Lock-on)
      if (fragment) {
        fragment.innerHTML = '<span style="color: var(--color-phosphor-green); font-weight: 600;">CARRIER LOCKED [101.3 MHz]: &ldquo;To whoever is still scanning the dial: the kettle is still warm on the bench, and the harbour light is cutting through the rain. You are off-route, but you aren&rsquo;t lost. Head back to the home carrier at / whenever you&rsquo;re ready.&rdquo; &mdash; Night Operator</span>';
        fragment.classList.add('phosphor-locked');
      }
      if (fragmentSourceTag) fragmentSourceTag.textContent = 'PHOSPHOR LOCK 101.3 MHz';
      if (carrierStatus) {
        carrierStatus.textContent = 'LOCKED: 101.3 MHz [GHOST]';
        carrierStatus.className = 'carrier-chip locked-phosphor';
      }
      if (needle) needle.classList.add('phosphor');
      if (dialPip) dialPip.classList.add('phosphor');
    } else if (Math.abs(freq - 94.4) < 0.08) {
      // 94.4 MHz DEFAULT OPERATOR LOG
      if (fragment) {
        fragment.textContent = '“...03:41 AM. Tower beacons steady against the fog. Transmitter shed temperature 41°F. If you are hearing this, the night engineer has signed off. The carrier will drift until morning power down...”';
        fragment.classList.remove('phosphor-locked');
      }
      if (fragmentSourceTag) fragmentSourceTag.textContent = 'RELAY 94.4 MHz';
      if (carrierStatus) {
        carrierStatus.textContent = 'CARRIER: 94.4 MHz';
        carrierStatus.className = 'carrier-chip';
      }
      if (needle) needle.classList.remove('phosphor');
      if (dialPip) dialPip.classList.remove('phosphor');
    } else if (freq < 92.0) {
      if (fragment) {
        fragment.textContent = `“...${fixed} MHz... low-band coastal static. Rain washing across the tower guy wires at Cape Lookout.”`;
        fragment.classList.remove('phosphor-locked');
      }
      if (fragmentSourceTag) fragmentSourceTag.textContent = `COASTAL AIR ${fixed} MHz`;
      if (carrierStatus) {
        carrierStatus.textContent = 'CARRIER: DRIFT';
        carrierStatus.className = 'carrier-chip';
      }
      if (needle) needle.classList.remove('phosphor');
      if (dialPip) dialPip.classList.remove('phosphor');
    } else if (freq >= 96.0 && freq <= 99.0) {
      if (fragment) {
        fragment.textContent = `“...${fixed} MHz... sub-band hum. Channel 2 audio fader resting at zero in the empty control booth.”`;
        fragment.classList.remove('phosphor-locked');
      }
      if (fragmentSourceTag) fragmentSourceTag.textContent = `SUB-BAND ${fixed} MHz`;
      if (carrierStatus) {
        carrierStatus.textContent = 'CARRIER: IDLE';
        carrierStatus.className = 'carrier-chip';
      }
      if (needle) needle.classList.remove('phosphor');
      if (dialPip) dialPip.classList.remove('phosphor');
    } else if (freq > 103.5) {
      if (fragment) {
        fragment.textContent = `“...${fixed} MHz... high-band flutter. Distant navigational foghorn echoing off the outer breakwater.”`;
        fragment.classList.remove('phosphor-locked');
      }
      if (fragmentSourceTag) fragmentSourceTag.textContent = `HIGH-BAND ${fixed} MHz`;
      if (carrierStatus) {
        carrierStatus.textContent = 'CARRIER: WEAK';
        carrierStatus.className = 'carrier-chip';
      }
      if (needle) needle.classList.remove('phosphor');
      if (dialPip) dialPip.classList.remove('phosphor');
    } else {
      if (fragment) {
        fragment.textContent = `“...${fixed} MHz... unmodulated carrier tone. Needle voltage holds steady, but the studio microphones are closed.”`;
        fragment.classList.remove('phosphor-locked');
      }
      if (fragmentSourceTag) fragmentSourceTag.textContent = `CARRIER ${fixed} MHz`;
      if (carrierStatus) {
        carrierStatus.textContent = 'CARRIER: OPEN';
        carrierStatus.className = 'carrier-chip';
      }
      if (needle) needle.classList.remove('phosphor');
      if (dialPip) dialPip.classList.remove('phosphor');
    }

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

  // Rotary Knob Drag & Keyboard Controls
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

  // Minimal 1-Line Note Logging
  if (noteForm && noteInput) {
    const saved = localStorage.getItem('foxus_404_note');
    if (saved && noteStatus) {
      noteStatus.textContent = `RECORDED: "${saved}"`;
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

  // Lightweight Procedural Noise Canvas
  const canvas = document.getElementById('noise-canvas');
  if (canvas && !motionReduced) {
    const ctx = canvas.getContext('2d', { alpha: true });
    let animId = null;
    let lastDraw = 0;
    const fpsInterval = 1000 / 18;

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
            const grey = (Math.random() * 190) | 0;
            buf[i] = (160 << 24) | (grey << 16) | (grey << 8) | grey;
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

  // Initial Tuner Setup (Default: 94.4 MHz)
  if (slider) {
    updateTuner(slider.value || 94.4);
  }
})();
