const allModes = [...rail.children];
const scenes = [...document.querySelectorAll('main section')].map(root => ({
  root, id:root.id, name:root.getAttribute('aria-label'), paths:new Map(),
  modes:allModes.filter(b => root.id === 'home' || !homeOnly.has(b.dataset.effect)),
}));
let active;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const durations = { breath: 24, curtains: 30, silk: 34, bars: 32, water: 38,
  clouds: 30, ripple: 26, veil: 32, prism: 30, tide: 28, orbit: 24 };
const textures = { curtains: foldLayers, silk: foldLayers, bars: opticLayers, water: waterLayers,
  ripple: movingSilk, veil: movingVeil, prism: movingPrism, tide: movingTide };
const colors = ['#239eff', '#4937ed'];
const { sin, cos, PI } = Math;

// All paths are periodic. Sample once and leave playback to the browser.
function frame(x, y, width, height, opacity, tilt = 0) {
  return [x, y, width, height, opacity, tilt];
}

// Scale deviations around each layer's own center, including the color crossfade.
function keyframes({samples, center}, settings) {
  const gain = settings.motion / 100;
  return samples.map(sample => {
    const [x, y, width, height, opacity, tilt] = gain === 1 ? sample :
      sample.map((v, i) => center[i] + gain * (v - center[i]));
    return {
      transform: `translate(${x}%,${y}%) rotate(${tilt}deg) scale(${Math.max(.05,width)},${Math.max(.05,height)})`,
      opacity: Math.min(1, Math.max(0, opacity)),
    };
  });
}

function updateMotion() {
  for (const [animation, path] of active.paths) animation.effect.setKeyframes(keyframes(path, active.settings));
}

function layers(effect, add) {
  if (textures[effect]) return textures[effect](effect, add);
  if (effect === 'clouds') return cloudLayers(add);
  if (effect === 'orbit') return orbitLayers(add);
  if (effect === 'breath') {
    colors.forEach((color, i) => add(color, t => {
      const size = 1 + .14 * sin(t);
      return frame((i ? 12 : -12) * size, 0, .76 * size, .93 * size, .45 - .09 * sin(t));
    }));
  }
}

function playback(scene = active) {
  const {root, paused, settings, paths} = scene;
  const toggle = root.querySelector('.toggle');
  const label = paused ? 'Продолжить' : 'Пауза';
  toggle.setAttribute('aria-label', label);
  toggle.title = label;
  toggle.querySelector('path').setAttribute('d', paused ? 'M7 4L20 12L7 20Z' : 'M6 4h4v16H6zM14 4h4v16h-4z');
  for (const a of paths.keys()) {
    a.updatePlaybackRate(settings.speed);
    if (paused) a.pause();
    else a.play();
  }
}

// Change the editor's target without rebuilding either animation.
function select(scene) {
  active = scene;
  for (const {root} of scenes) {
    root.classList.toggle('active', root === scene.root);
    root.querySelector('.select').setAttribute('aria-pressed', root === scene.root);
  }
  document.querySelector('#target').textContent = `Пресеты: ${scene.name}`;
  for (const button of allModes) {
    button.hidden = !scene.modes.includes(button);
    const selected = button.dataset.mode === scene.mode;
    button.setAttribute('aria-pressed', selected);
    button.tabIndex = selected ? 0 : -1;
  }
  showPreset();
  revealPreset();
}

function revealPreset() {
  rail.querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest', inline:'center'});
  showWholePresets();
}

// Keep the scroll range and keyboard focus stable when a chip crosses an edge.
function showWholePresets() {
  const {left, right} = rail.getBoundingClientRect();
  for (const button of active.modes) {
    const bounds = button.getBoundingClientRect();
    button.classList.toggle('clipped', bounds.left < left - 1 || bounds.right > right + 1);
  }
}
rail.addEventListener('scroll', showWholePresets);
// Tab returns to the selected preset. A pointer must finish its click before the rail moves.
rail.addEventListener('focusin', event => {
  if (event.target.dataset.mode === active.mode) revealPreset();
});

function currentTime(scene) {
  return scene.paths.keys().next().value?.currentTime ?? 0;
}

function draw(scene, mode, params) {
  const {root, modes, paths} = scene;
  let selected = modes.find(b => b.dataset.mode === mode);
  if (!selected) {
    mode = root.dataset.default;
    selected = modes.find(b => b.dataset.mode === mode);
    params = null;
  }
  const effect = selected.dataset.effect;
  let time = scene.effect === effect ? currentTime(scene) : 0;
  Object.assign(scene, {mode, effect});
  root.querySelector('.select span').textContent = selected.textContent;
  if (params) {
    const still = Number(params.get('still'));
    scene.paused = params.has('still') || reduced.matches;
    time = Number.isFinite(still) && still >= 0 && still <= durations[effect] * 1000 ? still : 0;
  }
  loadPreset(scene, params);
  for (const a of paths.keys()) a.cancel();
  paths.clear();
  root.querySelectorAll('.field i').forEach(node => node.remove());
  root.querySelectorAll('.field').forEach((field, index) => {
    field.classList.toggle('drift', effect === 'clouds' || effect === 'orbit');
    field.classList.toggle('textured', !!textures[effect]);
    layers(effect, (color, sample) => {
      const node = document.createElement('i');
      if (textures[effect]) node.style.background = color;
      else node.style.setProperty('--color', color);
      field.append(node);
      const samples = Array.from({length: 96}, (_, k) => sample(2 * PI * k / 96 + index * 1.7));
      const center = samples[0].map((_, i) => samples.reduce((sum, s) => sum + s[i], 0) / samples.length);
      samples.push(samples[0]);
      const path = {samples, center};
      const animation = node.animate(keyframes(path, scene.settings), {duration: durations[effect] * 1000, iterations: Infinity});
      paths.set(animation, path);
      animation.currentTime = time;
    });
  });
  applyLight(scene);
  playback(scene);
}

function saveRoute() {
  const other = scenes.find(s => s !== active);
  history.replaceState(null, '', `#${active.id}/${active.mode}/${other.mode}`);
}
function choose(scene, mode) {
  if (scene.mode !== mode) draw(scene, mode);
  select(scene);
  saveRoute();
}
function fromLink() {
  const [route, query] = location.hash.slice(1).split('?');
  const [s, m, otherMode] = route.split('/');
  const scene = scenes.find(item => item.id === s) ?? scenes[0];
  const other = scenes.find(item => item !== scene);
  const params = query ? new URLSearchParams(query) : null;
  // Older copied favorites used the effect name without the my- prefix.
  const favorite = params && Object.hasOwn(defaults, 'my-' + m);
  scene.paused = reduced.matches;
  if (!other.mode || otherMode || !route) {
    other.paused = reduced.matches;
    draw(other, otherMode);
  }
  draw(scene, favorite ? 'my-' + m : m, params);
  select(scene);
}
function step(scene, delta) {
  const {modes, mode} = scene;
  const index = modes.findIndex(b => b.dataset.mode === mode);
  const next = modes[(index + delta + modes.length) % modes.length];
  const moveFocus = modes.includes(document.activeElement);
  choose(scene, next.dataset.mode);
  if (moveFocus) next.focus({preventScroll:true});
}
for (const scene of scenes) {
  const {root, name} = scene;
  root.prepend(document.querySelector('#toolbar').content.cloneNode(true));
  root.querySelector('strong').textContent = name;
  root.querySelector('.select').title = `Настроить: ${name}`;
  root.querySelector('.prev').onclick = () => step(scene, -1);
  root.querySelector('.next').onclick = () => step(scene, 1);
  root.querySelector('.toggle').onclick = () => {
    scene.paused = !scene.paused;
    playback(scene);
    choose(scene, scene.mode);
  };
  for (const node of root.querySelectorAll('.select,.preview')) {
    node.onclick = () => { if (active !== scene) choose(scene, scene.mode); };
  }
}
window.addEventListener('keydown', event => {
  if (event.target instanceof HTMLInputElement || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  const scene = scenes.find(s => s.root.contains(event.target)) ?? active;
  step(scene, event.key === 'ArrowLeft' ? -1 : 1);
});
for (const b of allModes) b.onclick = () => choose(active, b.dataset.mode);
reduced.onchange = () => {
  for (const scene of scenes) {
    scene.paused = reduced.matches;
    playback(scene);
  }
  clearCopy();
};
window.onhashchange = fromLink;
fromLink();
document.fonts.ready.then(revealPreset);
new ResizeObserver(revealPreset).observe(rail);
