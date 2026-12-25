const scenes = document.querySelectorAll('[data-scene]');
const allModes = [...document.querySelectorAll('[data-mode]')];
const lastMode = new Map();
let modes, activeGroup, effect;
const options = document.querySelector('.options');
const toggle = document.querySelector('#toggle');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const durations = { flow: 28, breath: 24, liquid: 36, aurora: 32, mesh: 42,
  curtains: 30, silk: 34, rays: 26, bars: 32, water: 38,
  clouds: 30, ripple: 26, veil: 32, prism: 30, tide: 28, orbit: 24 };
const textures = { curtains: foldLayers, silk: foldLayers, rays: opticLayers, bars: opticLayers, water: waterLayers,
  ripple: movingSilk, veil: movingVeil, prism: movingPrism, tide: movingTide };
const colors = ['#239eff', '#4937ed'];
const { sin, cos, PI } = Math;
let paused = reduced.matches;
let scene, mode;
let animations = [];
const paths = new Map();

// All paths are periodic. Sample once and leave playback to the browser.
function frame(x, y, width, height, opacity, tilt = 0) {
  return [x, y, width, height, opacity, tilt];
}

// Scale deviations around each layer's own center, including the color crossfade.
function keyframes({samples, center}) {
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
  for (const [animation, path] of paths) animation.effect.setKeyframes(keyframes(path));
}

function layers(effect, add) {
  if (textures[effect]) return textures[effect](effect, add);
  if (effect === 'clouds') return cloudLayers(add);
  if (effect === 'orbit') return orbitLayers(add);
  if (effect === 'mesh') {
    // Stagger the four soft spots, with a slower drift across the whole field.
    ['#00cadf', '#3942ed', '#147eff', '#9053ff'].forEach((color, i) => {
      add(color, t => {
        const phase = t + i * PI / 2;
        return frame((i - 1.5) * 14 + 11 * sin(phase) + 4 * cos(t),
          15 * cos(2 * t + i * 1.8), .7 + .14 * cos(phase), .88 + .13 * sin(phase),
          .32 + .13 * sin(2 * phase + t), 20 * sin(phase));
      });
    });
    return;
  }
  if (effect === 'aurora') {
    // A wave passes across five overlapping pools of light.
    ['#149eff', '#248bff', '#396eff', '#4254ff', '#5534ec'].forEach((color, i) => {
      add(color, t => {
        const wave = t - i * 1.08;
        return frame((i - 2) * 13, 14 * sin(wave), .57, .68 + .09 * cos(wave), .23, -9 * cos(wave));
      });
    });
    return;
  }

  for (const side of [-1, 1]) {
    const color = colors[side === -1 ? 0 : 1];
    if (effect === 'flow') {
      // Exchange the two colors at fixed locations, keeping their total weight steady.
      for (const [i, tint] of colors.entries()) {
        add(tint, t => frame(side * 13, 0, .8, .94, .25 + (i ? 1 : -1) * .215 * cos(t + side * 1.12)));
      }
    } else if (effect === 'breath') {
      add(color, t => {
        const size = 1 + .14 * sin(t);
        return frame(side * 12 * size, 0, .76 * size, .93 * size, .45 - .09 * sin(t));
      });
    } else if (effect === 'liquid') {
      add(color, t => frame(side * 18 * cos(t), side * 14 * sin(t) + 4 * sin(2 * t),
        .77 + .13 * sin(2 * t), .91 - .14 * sin(2 * t), .47, side * 16 * sin(t)));
    }
  }
}

function playback() {
  const still = mode === 'original';
  toggle.disabled = still;
  const label = paused || still ? 'Продолжить' : 'Пауза';
  toggle.setAttribute('aria-label', label);
  toggle.title = label;
  document.querySelector('#symbol').setAttribute('d', paused || still ? 'M7 4L20 12L7 20Z' : 'M6 4h4v16H6zM14 4h4v16h-4z');
  for (const a of animations) {
    a.updatePlaybackRate(settings.speed);
    if (paused) a.pause();
    else a.play();
  }
}

// Keep the scroll width stable while hiding incomplete buttons at either edge.
function showWholeModes() {
  const left = options.scrollLeft;
  const right = left + options.clientWidth;
  for (const button of modes) {
    const start = button.offsetLeft;
    const clipped = start < left - 1 || start + button.offsetWidth > right + 1;
    button.style.visibility = clipped ? 'hidden' : '';
  }
}

function centerMode() {
  const active = modes.find(b => b.dataset.mode === mode);
  options.scrollLeft = active.offsetLeft + (active.offsetWidth - options.clientWidth) / 2;
  showWholeModes();
}

function draw(nextScene, nextMode, params) {
  const selected = allModes.find(b => b.dataset.mode === nextMode);
  const nextEffect = selected.dataset.effect ?? nextMode;
  let time = effect === nextEffect ? animations[0]?.currentTime ?? 0 : 0;
  scene = nextScene;
  mode = nextMode;
  effect = nextEffect;
  activeGroup = selected.dataset.groupId;
  lastMode.set(activeGroup, mode);
  for (const button of groups) button.setAttribute('aria-pressed', button.dataset.group === activeGroup);
  modes = allModes.filter(b => b.dataset.groupId === activeGroup);
  for (const button of allModes) {
    button.hidden = button.dataset.groupId !== activeGroup;
    button.setAttribute('aria-pressed', button === selected);
    button.tabIndex = button === selected ? 0 : -1;
  }
  document.querySelector('output').textContent = selected.textContent;
  if (params) {
    const still = Number(params.get('still'));
    paused = params.has('still') || reduced.matches;
    time = Number.isFinite(still) && still >= 0 && still <= durations[effect] * 1000 ? still : 0;
  }
  loadPreset(params);
  for (const button of scenes) {
    const active = button.dataset.scene === scene;
    button.setAttribute('aria-pressed', active);
    document.getElementById(button.dataset.scene).hidden = !active;
  }
  centerMode();
  for (const a of animations) a.cancel();
  animations = [];
  paths.clear();
  document.querySelectorAll('.field i').forEach(node => node.remove());
  document.querySelector('.source').hidden = mode !== 'original';
  document.querySelectorAll(`#${scene} .field`).forEach((field, index) => {
    field.classList.toggle('drift', effect === 'clouds' || effect === 'orbit');
    field.classList.toggle('textured', !!textures[effect]);
    field.classList.toggle('fan', effect === 'rays');
    layers(effect, (color, sample) => {
      const node = document.createElement('i');
      if (textures[effect]) node.style.background = color;
      else node.style.setProperty('--color', color);
      field.append(node);
      const samples = Array.from({length: 96}, (_, k) => sample(2 * PI * k / 96 + index * 1.7));
      const center = samples[0].map((_, i) => samples.reduce((sum, s) => sum + s[i], 0) / samples.length);
      samples.push(samples[0]);
      const path = {samples, center};
      const animation = node.animate(keyframes(path), {duration: durations[effect] * 1000, iterations: Infinity});
      paths.set(animation, path);
      animation.currentTime = time;
      animations.push(animation);
    });
  });
  applyLight();
  playback();
}

function choose(nextScene, nextMode) {
  if (scene === nextScene && mode === nextMode) return;
  draw(nextScene, nextMode);
  history.replaceState(null, '', `#${scene}/${mode}`);
}
function fromLink() {
  const [route, query] = location.hash.slice(1).split('?');
  const [s, m] = route.split('/');
  const params = query ? new URLSearchParams(query) : null;
  const favorite = params && Object.hasOwn(favorites, m) && Object.entries(controls).every(([key, c]) =>
    params.has(key) && Number(params.get(key)) === (favorites[m][key] ?? c.initial));
  const id = allModes.some(b => b.dataset.mode === m) ? m : 'clouds';
  draw(s === 'studio' ? s : 'home', favorite ? 'my-' + id : id, params);
}
function step(delta) {
  const index = modes.findIndex(b => b.dataset.mode === mode);
  const next = modes[(index + delta + modes.length) % modes.length];
  const moveFocus = modes.includes(document.activeElement);
  choose(scene, next.dataset.mode);
  if (moveFocus) next.focus({preventScroll:true});
}
document.querySelector('#prev').onclick = () => step(-1);
document.querySelector('#next').onclick = () => step(1);
window.addEventListener('keydown', event => {
  if (event.target instanceof HTMLInputElement || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  step(event.key === 'ArrowLeft' ? -1 : 1);
});
options.addEventListener('scroll', showWholeModes);
window.addEventListener('resize', centerMode);
for (const b of scenes) b.onclick = () => choose(b.dataset.scene, mode);
for (const b of allModes) b.onclick = () => choose(scene, b.dataset.mode);
for (const b of groups) b.onclick = () => {
  const group = b.dataset.group;
  choose(scene, lastMode.get(group) ?? allModes.find(m => m.dataset.groupId === group).dataset.mode);
};
toggle.onclick = () => { paused = !paused; clearCopy(); playback(); };
reduced.onchange = () => { paused = reduced.matches; playback(); };
window.onhashchange = fromLink;
fromLink();
document.fonts.ready.then(centerMode);
