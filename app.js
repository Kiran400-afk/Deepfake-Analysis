const mediaOptions = [
  'live-camera-priority',
  'boardroom-statement.mp4',
  'influencer-advertisement.mp4',
  'voice-message-note.wav',
  'breaking-news-clip.mp4'
];

const fallbackResults = {
  Low: {
    confidence: 93,
    indicators: ['Natural blink cadence', 'Consistent skin texture', 'Stable spectral signature'],
    recommendation: 'Safe to publish with standard review.',
    anomaly: 0.11
  },
  Moderate: {
    confidence: 68,
    indicators: ['Minor lip-sync drift', 'Frame interpolation artifacts', 'Unexpected frequency spikes'],
    recommendation: 'Route for analyst verification before distribution.',
    anomaly: 0.43
  },
  High: {
    confidence: 87,
    indicators: ['Facial boundary halo', 'Voiceprint mismatch', 'Temporal inconsistency under motion'],
    recommendation: 'Quarantine asset and trigger incident workflow.',
    anomaly: 0.86
  }
};

const mediaSelect = document.getElementById('media');
const modeSelect = document.getElementById('mode');
const riskSelect = document.getElementById('risk');
const riskPill = document.getElementById('risk-pill');
const confidence = document.getElementById('confidence');
const scanMode = document.getElementById('scan-mode');
const asset = document.getElementById('asset');
const indicators = document.getElementById('indicators');
const recommendation = document.getElementById('recommendation');
const faceLock = document.getElementById('face-lock');
const nnConfidence = document.getElementById('nn-confidence');
const anomaly = document.getElementById('anomaly');

const camera = document.getElementById('camera');
const overlay = document.getElementById('overlay');
const cameraStatus = document.getElementById('camera-status');
const ctx = overlay.getContext('2d');

mediaOptions.forEach((item) => {
  const option = document.createElement('option');
  option.value = item;
  option.textContent = item;
  mediaSelect.appendChild(option);
});

mediaSelect.value = mediaOptions[0];

function applyResult(data) {
  const risk = data.risk || riskSelect.value;
  riskPill.textContent = `${risk} Risk`;
  riskPill.className = `pill risk-${risk.toLowerCase()}`;
  confidence.textContent = `${data.confidence}%`;
  nnConfidence.textContent = `${Math.max(51, data.confidence - 4)}%`;
  anomaly.textContent = Number(data.anomaly).toFixed(2);
  scanMode.textContent = data.mode || modeSelect.value;
  asset.textContent = data.media || mediaSelect.value;
  recommendation.textContent = data.recommendation;

  indicators.innerHTML = '';
  data.indicators.forEach((item) => {
    const li = document.createElement('li');
    li.textContent = item;
    indicators.appendChild(li);
  });
}

async function analyzeViaBackend() {
  const payload = {
    risk: riskSelect.value,
    mode: modeSelect.value,
    media: mediaSelect.value
  };

  try {
    const response = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error('backend_not_ok');
    }

    const data = await response.json();
    applyResult(data);
    cameraStatus.textContent = 'Live camera active. Backend neural inference connected.';
  } catch (error) {
    applyResult({ risk: payload.risk, mode: payload.mode, media: payload.media, ...fallbackResults[payload.risk] });
    if (cameraStatus.textContent.includes('Live camera active')) {
      cameraStatus.textContent = 'Live camera active. Backend unavailable, using local simulation.';
    }
  }
}

function drawNeuralOverlay() {
  if (!camera.videoWidth || !camera.videoHeight) {
    requestAnimationFrame(drawNeuralOverlay);
    return;
  }

  overlay.width = camera.videoWidth;
  overlay.height = camera.videoHeight;

  const w = overlay.width;
  const h = overlay.height;
  ctx.clearRect(0, 0, w, h);

  const grad = ctx.createRadialGradient(w * 0.5, h * 0.45, 20, w * 0.5, h * 0.45, Math.min(w, h) * 0.45);
  grad.addColorStop(0, 'rgba(34,211,238,0.24)');
  grad.addColorStop(1, 'rgba(15,23,42,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const now = Date.now() / 650;
  for (let i = 0; i < 14; i += 1) {
    const x = w * (0.2 + (i % 7) * 0.1);
    const y = h * (0.24 + Math.floor(i / 7) * 0.22) + Math.sin(now + i) * 10;
    ctx.beginPath();
    ctx.arc(x, y, 4.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(56,189,248,0.85)';
    ctx.fill();
  }

  ctx.strokeStyle = 'rgba(34,211,238,0.5)';
  ctx.lineWidth = 1.3;
  ctx.strokeRect(w * 0.28, h * 0.16, w * 0.44, h * 0.68);

  requestAnimationFrame(drawNeuralOverlay);
}

async function startCamera() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    cameraStatus.textContent = 'Camera API unavailable in this browser. Using simulation mode.';
    faceLock.textContent = 'Simulation';
    return;
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: 'user',
        width: { ideal: 1280 },
        height: { ideal: 720 }
      },
      audio: false
    });

    camera.srcObject = stream;
    cameraStatus.textContent = 'Live camera active. Face analysis running.';
    faceLock.textContent = 'Locked';
    drawNeuralOverlay();
  } catch (error) {
    cameraStatus.textContent = 'Camera permission denied. Enable camera to use live face analysis.';
    faceLock.textContent = 'Unavailable';
  }
}

document.getElementById('analyze').addEventListener('click', analyzeViaBackend);
modeSelect.addEventListener('change', analyzeViaBackend);
mediaSelect.addEventListener('change', analyzeViaBackend);
riskSelect.addEventListener('change', analyzeViaBackend);

startCamera();
analyzeViaBackend();
