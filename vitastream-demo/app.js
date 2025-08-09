// i18n strings
const I18N = {
  en: {
    subtitle: "Groundwater safety for farmers",
    offline: "Offline",
    farmerView: "Farmer View",
    partnerView: "Partner View",
    statusSubtitle: "Real-time water quality near your farm",
    whatToDo: "What should I do?",
    triggerSpike: "Trigger Spike",
    blockchainTitle: "Reading Hash (Blockchain simulation)",
    timeline: "Timeline",
    riskLegend: "Risk:",
    low: "Low",
    medium: "Medium",
    high: "High",
    advice_ok: "Water looks safe. Proceed with normal irrigation.",
    advice_med: "Slight risk detected. Consider simple bio-filter and retest in 24h.",
    advice_high: "High contamination detected! Apply bio-filter and avoid irrigation today.",
    alert_high: "High contamination detected! Apply bio-filter and avoid irrigation today.",
  },
  hi: {
    subtitle: "किसानों के लिए भूजल सुरक्षा",
    offline: "ऑफ़लाइन",
    farmerView: "किसान दृश्य",
    partnerView: "भागीदार दृश्य",
    statusSubtitle: "आपके खेत के पास रीयल-टाइम पानी की गुणवत्ता",
    whatToDo: "मुझे क्या करना चाहिए?",
    triggerSpike: "प्रदूषण बढ़ाएँ",
    blockchainTitle: "रीडिंग हैश (ब्लॉकचैन सिमुलेशन)",
    timeline: "समयरेखा",
    riskLegend: "जोखिम:",
    low: "कम",
    medium: "मध्यम",
    high: "उच्च",
    advice_ok: "पानी सुरक्षित दिख रहा है। सामान्य सिंचाई करें।",
    advice_med: "हल्का जोखिम। सरल बायो-फिल्टर लगाएँ और 24 घंटे में फिर जाँचें।",
    advice_high: "उच्च प्रदूषण! बायो-फिल्टर लगाएँ और आज सिंचाई से बचें।",
    alert_high: "उच्च प्रदूषण! बायो-फिल्टर लगाएँ और आज सिंचाई से बचें।",
  },
};

let currentLang = 'en';
function t(key) { return I18N[currentLang][key] || key; }

// Elements
const tabs = document.querySelectorAll('.tab');
const tabContents = document.querySelectorAll('.tab-content');
const statusDot = document.getElementById('statusDot');
const statusTitle = document.getElementById('statusTitle');
const statusSubtitle = document.getElementById('statusSubtitle');
const metricsEl = document.getElementById('metrics');
const adviceEl = document.getElementById('advice');
const whatToDoBtn = document.getElementById('whatToDoBtn');
const triggerSpikeBtn = document.getElementById('triggerSpikeBtn');
const offlineToggle = document.getElementById('offlineToggle');
const readingHashEl = document.getElementById('readingHash');
const alertBanner = document.getElementById('alertBanner');
const alertText = document.getElementById('alertText');
const dismissAlert = document.getElementById('dismissAlert');
const timeSlider = document.getElementById('timeSlider');
const timeLabel = document.getElementById('timeLabel');
const langEn = document.getElementById('lang-en');
const langHi = document.getElementById('lang-hi');

// Tabs behavior
for (const tab of tabs) {
  tab.addEventListener('click', () => {
    tabs.forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    const target = tab.getAttribute('data-tab');
    tabContents.forEach(c => c.classList.remove('active'));
    document.getElementById(target).classList.add('active');
    setTimeout(() => map.invalidateSize(), 50);
  });
}

// Language
function applyLang() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const key = el.getAttribute('data-i18n');
    el.textContent = t(key);
  });
}
langEn.addEventListener('click', () => { currentLang = 'en'; applyLang(); renderUI(latestReading); });
langHi.addEventListener('click', () => { currentLang = 'hi'; applyLang(); renderUI(latestReading); });

// Prediction thresholds
function getRisk(reading) {
  let score = 0;
  if (reading.pH < 6.5 || reading.pH > 8.5) score += 2;
  if (reading.tds > 500) score += 1;
  if (reading.nitrate > 50) score += 2;
  if (score >= 3) return 'high';
  if (score >= 1) return 'med';
  return 'low';
}

function riskColor(risk) {
  if (risk === 'high') return '#ef4444';
  if (risk === 'med') return '#f59e0b';
  return '#22c55e';
}

function riskLabel(risk) {
  if (risk === 'high') return t('high');
  if (risk === 'med') return t('medium');
  return t('low');
}

function adviceForRisk(risk) {
  if (risk === 'high') return t('advice_high');
  if (risk === 'med') return t('advice_med');
  return t('advice_ok');
}

// Sensor simulation
const SENSOR_SITES = [
  { id: 'farm-a', name: 'Farm A', lat: 28.6139, lng: 77.2090 },
  { id: 'farm-b', name: 'Farm B', lat: 28.7041, lng: 77.1025 },
  { id: 'well-1', name: 'Well 1', lat: 28.5355, lng: 77.3910 },
  { id: 'well-2', name: 'Well 2', lat: 28.4595, lng: 77.0266 },
];

let history = []; // array of { ts, readings: { [siteId]: reading } }
let latestReading = null;
let spikeActive = false;

function baseReading() {
  // safe baseline ranges
  return {
    pH: +(6.8 + (Math.random() - 0.5) * 0.6).toFixed(2),
    tds: Math.floor(300 + (Math.random() - 0.5) * 80),
    nitrate: Math.floor(20 + (Math.random() - 0.5) * 10),
  };
}

function applySpike(r) {
  if (!spikeActive) return r;
  return {
    pH: +(r.pH + (Math.random() * 1.2 - 0.2)).toFixed(2),
    tds: r.tds + 400 + Math.floor(Math.random() * 200),
    nitrate: r.nitrate + 60 + Math.floor(Math.random() * 40),
  };
}

function tick() {
  const readings = {};
  for (const site of SENSOR_SITES) {
    readings[site.id] = applySpike(baseReading());
  }
  const frame = { ts: Date.now(), readings };
  history.push(frame);
  if (history.length > 60) history.shift();
  latestReading = { siteId: 'farm-a', ...readings['farm-a'] };
  onNewReading(frame);
}

async function sha256Hex(str) {
  const enc = new TextEncoder();
  const buf = await crypto.subtle.digest('SHA-256', enc.encode(str));
  const arr = Array.from(new Uint8Array(buf));
  return arr.map(b => b.toString(16).padStart(2, '0')).join('');
}

async function onNewReading(frame) {
  renderUI({ siteId: 'farm-a', ...frame.readings['farm-a'] });
  updateMap(frame);
  const hashInput = JSON.stringify(frame);
  const hash = await sha256Hex(hashInput);
  readingHashEl.textContent = hash.slice(0, 16) + '…';
}

function renderUI(reading) {
  if (!reading) return;
  const risk = getRisk(reading);
  // Status visuals
  statusDot.style.background = riskColor(risk);
  statusDot.style.boxShadow = `0 0 12px ${riskColor(risk)}88`;
  statusTitle.textContent = `${riskLabel(risk)} risk`;
  statusSubtitle.textContent = t('statusSubtitle');

  // Metrics grid
  metricsEl.innerHTML = '';
  const items = [
    { label: 'pH', value: reading.pH },
    { label: 'TDS (ppm)', value: reading.tds },
    { label: 'Nitrate (mg/L)', value: reading.nitrate },
  ];
  for (const m of items) {
    const div = document.createElement('div');
    div.className = 'metric';
    div.innerHTML = `<div class="label">${m.label}</div><div class="value">${m.value}</div>`;
    metricsEl.appendChild(div);
  }

  adviceEl.textContent = adviceForRisk(risk);

  if (risk === 'high') {
    alertText.textContent = t('alert_high');
    alertBanner.classList.remove('hidden');
  }
}

whatToDoBtn.addEventListener('click', () => {
  if (!latestReading) return;
  const risk = getRisk(latestReading);
  alert(adviceForRisk(risk));
});

triggerSpikeBtn.addEventListener('click', () => {
  spikeActive = true;
  setTimeout(() => { spikeActive = false; }, 20000);
});

dismissAlert.addEventListener('click', () => {
  alertBanner.classList.add('hidden');
});

// Leaflet Map
let map = L.map('map').setView([28.61, 77.21], 10);
let tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
  maxZoom: 19,
  attribution: '&copy; OpenStreetMap'
}).addTo(map);

const siteMarkers = new Map();

function ensureMarkers() {
  for (const site of SENSOR_SITES) {
    if (!siteMarkers.has(site.id)) {
      const marker = L.circleMarker([site.lat, site.lng], {
        radius: 10,
        color: '#111',
        weight: 1,
        fillColor: '#22c55e',
        fillOpacity: 0.9,
      }).addTo(map);
      marker.bindTooltip(site.name);
      siteMarkers.set(site.id, marker);
    }
  }
}
ensureMarkers();

function updateMap(frame) {
  ensureMarkers();
  const idx = history.length - 1;
  timeSlider.max = Math.max(0, history.length - 1).toString();
  timeSlider.value = idx.toString();
  timeLabel.textContent = new Date(frame.ts).toLocaleTimeString();

  for (const site of SENSOR_SITES) {
    const reading = frame.readings[site.id];
    const risk = getRisk(reading);
    const marker = siteMarkers.get(site.id);
    marker.setStyle({ fillColor: riskColor(risk) });
    marker.setRadius(risk === 'high' ? 12 : risk === 'med' ? 10 : 8);
    marker.bindPopup(`
      <b>${site.name}</b><br/>
      pH: ${reading.pH}<br/>
      TDS: ${reading.tds} ppm<br/>
      Nitrate: ${reading.nitrate} mg/L<br/>
      Risk: <b style="color:${riskColor(risk)}">${riskLabel(risk)}</b>
    `);
  }
}

timeSlider.addEventListener('input', () => {
  const idx = parseInt(timeSlider.value, 10);
  const frame = history[idx];
  if (!frame) return;
  timeLabel.textContent = new Date(frame.ts).toLocaleTimeString();
  updateMap(frame);
});

// Offline toggle behavior
offlineToggle.addEventListener('change', () => {
  if (offlineToggle.checked) {
    if (map.hasLayer(tileLayer)) map.removeLayer(tileLayer);
  } else {
    if (!map.hasLayer(tileLayer)) tileLayer.addTo(map);
  }
});

// Initial language apply
applyLang();

// Kick off simulation
for (let i = 0; i < 10; i++) tick();
renderUI(latestReading);
setInterval(tick, 2500);