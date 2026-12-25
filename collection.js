// Fixed originals live outside browser storage. Each gets a separate editable copy.
const favorites = {
  breath:   {speed:2.85, motion:143, hue:11, color:530, blur:20, size:261},
  curtains: {speed:1.75, motion:500, hue:-8, color:406, blur:100},
  silk:     {speed:8.4, motion:0, blur:8, size:138},
  bars:     {speed:4.45, size:104},
  water:    {},
};
const defaults = {};
const groups = [...document.querySelectorAll('[data-group]')];
const rail = document.querySelector('.options');
for (const button of rail.children) button.dataset.groupId = 'base';

function register(group, id, name, initial, effect = id) {
  const button = document.createElement('button');
  button.dataset.groupId = group;
  button.dataset.mode = id;
  button.dataset.effect = effect;
  button.textContent = name;
  defaults[id] = initial;
  rail.append(button);
}
for (const [id, values] of Object.entries(favorites)) {
  register('mine', 'my-' + id, rail.querySelector(`[data-mode="${id}"]`).textContent, values, id);
}
register('new', 'clouds', 'Облака', {speed:1.65, hue:8, color:210, blur:18, size:135});
register('new', 'ripple', 'Живой шёлк', {speed:2, blur:7, size:138});
register('new', 'veil', 'Вуаль', {speed:1.75, hue:-8, color:165, blur:32, size:128});
register('new', 'prism', 'Призма', {speed:2.5, blur:3, size:115});
register('new', 'tide', 'Прибой', {speed:1.5, size:132, blur:2});
register('new', 'orbit', 'Орбита', {speed:1.85, color:140, blur:10, size:118});
