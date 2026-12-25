const tune = document.querySelector('#tune');
const panel = document.querySelector('#panel');
const sliders = document.querySelector('#sliders');
const copyButton = document.querySelector('#copy');
const manual = document.querySelector('#manual');
const controls = {};
const presets = new Map();
let expanded = true;

// The same bounds apply to the UI, saved presets and pasted links.
for (const [key, title, min, max, initial, unit, step = 1] of [
  ['speed', 'Скорость', .05, 16, 1, '×', .05],
  ['motion', 'Размах', 0, 500, 100, '%'],
  ['power', 'Яркость', 0, 800, 100, '%'],
  ['hue', 'Оттенок', -180, 180, 0, '°'],
  ['color', 'Насыщенность', 0, 600, 100, '%'],
  ['blur', 'Размытие', 0, 100, 0, ' px'],
  ['size', 'Масштаб', 10, 300, 100, '%'],
  ['angle', 'Поворот', -180, 180, 0, '°'],
  ['x', 'По горизонтали', -100, 100, 0, '%'],
  ['y', 'По вертикали', -100, 100, 0, '%'],
]) {
  const label = document.createElement('label');
  const input = document.createElement('input');
  const value = document.createElement('span');
  Object.assign(input, {type:'range', id:key, min, max, step, value:initial});
  input.setAttribute('aria-label', title);
  label.append(title, value, input);
  sliders.append(label);
  function show() {
    value.textContent = input.value.replace('.', ',') + unit;
    input.setAttribute('aria-valuetext', value.textContent);
  }
  controls[key] = {input, initial, show};
  input.oninput = () => {
    active.settings[key] = input.valueAsNumber;
    show();
    if (key === 'speed') playback();
    else if (key === 'motion') updateMotion();
    else applyLight();
    markChanges();
    clearCopy();
  };
  input.onchange = savePreset;
}

function showPanel() {
  panel.hidden = !expanded;
  tune.setAttribute('aria-expanded', !panel.hidden);
}
tune.onclick = () => { expanded = !expanded; showPanel(); };

function markChanges() {
  const {settings, mode} = active;
  const edited = Object.entries(controls).some(([key, c]) => settings[key] !== (defaults[mode]?.[key] ?? c.initial));
  document.querySelector('#reset').disabled = !edited;
  rail.querySelector('[aria-pressed=true]').classList.toggle('edited', edited);
}

function showPreset() {
  showPanel();
  clearCopy();
  for (const button of rail.children) button.classList.remove('edited');
  for (const [key, {input, show}] of Object.entries(controls)) {
    input.value = active.settings[key];
    show();
  }
  markChanges();
}

function storageKey({id, mode}) { return `glow:${id}:${mode}`; }

function loadPreset(scene, params) {
  const {mode} = scene;
  const keyName = storageKey(scene);
  let saved = presets.get(keyName);
  if (!saved) {
    try { saved = JSON.parse(localStorage.getItem(keyName) ?? localStorage.getItem('glow:' + mode)); } catch {}
  }
  scene.settings = {};
  for (const [key, {input, initial}] of Object.entries(controls)) {
    const raw = params ? params.get(key) : saved?.[key];
    input.value = raw != null && raw !== '' && Number.isFinite(+raw) ? +raw : defaults[mode]?.[key] ?? initial;
    scene.settings[key] = input.valueAsNumber;
  }
  presets.set(keyName, scene.settings);
}

function savePreset() {
  try { localStorage.setItem(storageKey(active), JSON.stringify(active.settings)); } catch {}
  saveRoute();
}

function applyLight({root, settings} = active) {
  for (const field of root.querySelectorAll('.field')) {
    field.removeAttribute('style');
    const {power, hue, color, blur, size, angle, x, y} = settings;
    field.style.translate = `${x - 50}% ${y - 50}%`;
    field.style.scale = size / 100;
    field.style.rotate = `${angle}deg`;
    const filters = [];
    if (power !== 100) filters.push(`brightness(${power}%)`);
    if (hue) filters.push(`hue-rotate(${hue}deg)`);
    if (color !== 100) filters.push(`saturate(${color}%)`);
    if (blur) filters.push(`blur(${blur}px)`);
    field.style.filter = filters.join(' ');
    if (!power) field.style.opacity = 0;
  }
}

document.querySelector('#reset').onclick = () => {
  loadPreset(active, new URLSearchParams());
  showPreset();
  savePreset();
  applyLight();
  updateMotion();
  playback();
};

function clearCopy() {
  manual.hidden = true;
  copyButton.textContent = 'Скопировать настройки';
}
copyButton.onclick = async () => {
  const {settings, mode, paused, effect} = active;
  const params = new URLSearchParams(settings);
  if (paused) params.set('still', Math.round(currentTime(active) % (durations[effect] * 1000)));
  const text = `#${active.id}/${mode}?${params}`;
  try {
    await navigator.clipboard.writeText(text);
    copyButton.textContent = 'Скопировано';
  } catch {
    copyButton.textContent = 'Скопируй строку ниже';
    manual.value = text;
    manual.hidden = false;
    manual.focus();
    manual.select();
  }
};
