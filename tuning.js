const tune = document.querySelector('#tune');
const panel = document.querySelector('#panel');
const sliders = document.querySelector('#sliders');
const copyButton = document.querySelector('#copy');
const manual = document.querySelector('#manual');
const controls = {};
const presets = new Map();
let settings;
let expanded = false;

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
    settings[key] = input.valueAsNumber;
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
  tune.disabled = mode === 'original';
  panel.hidden = tune.disabled || !expanded;
  tune.setAttribute('aria-expanded', !panel.hidden);
}
tune.onclick = () => { expanded = !expanded; showPanel(); };

function markChanges() {
  const edited = Object.entries(controls).some(([key, c]) => settings[key] !== (defaults[mode]?.[key] ?? c.initial));
  document.querySelector('#reset').disabled = !edited;
  document.querySelector('.options [aria-pressed=true]').classList.toggle('edited', edited);
}

function loadPreset(params) {
  showPanel();
  clearCopy();
  if (mode === 'original') return;
  let saved = presets.get(mode);
  if (!saved) {
    try { saved = JSON.parse(localStorage.getItem('glow:' + mode)); } catch {}
  }
  settings = {};
  for (const [key, {input, initial, show}] of Object.entries(controls)) {
    const raw = params ? params.get(key) : saved?.[key];
    input.value = raw != null && raw !== '' && Number.isFinite(+raw) ? +raw : defaults[mode]?.[key] ?? initial;
    settings[key] = input.valueAsNumber;
    show();
  }
  presets.set(mode, settings);
  markChanges();
}

function savePreset() {
  try { localStorage.setItem('glow:' + mode, JSON.stringify(settings)); } catch {}
  history.replaceState(null, '', `#${scene}/${mode}`);
}

function applyLight() {
  for (const field of document.querySelectorAll(`#${scene} .field`)) {
    field.removeAttribute('style');
    if (mode === 'original') continue;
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
  loadPreset(new URLSearchParams());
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
  const params = new URLSearchParams(settings);
  if (paused) params.set('still', Math.round(animations[0].currentTime % (durations[effect] * 1000)));
  const id = activeGroup === 'mine' && document.querySelector('#reset').disabled ? effect : mode;
  const text = `#${scene}/${id}?${params}`;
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
