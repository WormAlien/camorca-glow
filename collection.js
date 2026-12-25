// Fixed originals live outside browser storage. Each gets a separate editable copy.
const defaults = {};
const rail = document.querySelector('.options');
const homeOnly = new Set(['bars', 'prism']);

function register(group, effect, name, initial) {
  const id = group === 'mine' ? 'my-' + effect : effect;
  const button = document.createElement('button');
  button.dataset.mode = id;
  button.dataset.effect = effect;
  button.textContent = group === 'mine' ? `★ ${name}` : name;
  if (group === 'mine') button.title = `Мои: ${name}`;
  defaults[id] = initial;
  rail.append(button);
}
register('mine', 'breath', 'Дыхание', {speed:2.85, motion:143, hue:11, color:530, blur:20, size:261});
register('mine', 'curtains', 'Сияние', {speed:1.75, motion:500, hue:-8, color:406, blur:100});
register('mine', 'silk', 'Шёлк', {speed:8.4, motion:0, blur:8, size:138});
register('mine', 'bars', 'Полосы', {speed:4.45, size:104});
register('mine', 'water', 'Вода', {});
register('new', 'clouds', 'Облака', {speed:1.65, hue:8, color:210, blur:18, size:135});
register('new', 'ripple', 'Живой шёлк', {speed:2, blur:7, size:138});
register('new', 'veil', 'Вуаль', {speed:1.75, hue:-8, color:165, blur:32, size:128});
register('new', 'prism', 'Призма', {speed:2.5, blur:3, size:115});
register('new', 'tide', 'Прибой', {speed:1.5, size:132, blur:2});
register('new', 'orbit', 'Орбита', {speed:1.85, color:140, blur:10, size:118});
