'use strict';
const map = document.querySelector('#map');
const features = document.querySelector('#features');
const places = document.querySelector('#places');
const details = document.querySelector('#details');
const dock = document.querySelector('#detailBody');
const NS = 'http://www.w3.org/2000/svg';
const initial = { x: 450, y: 550, zoom: 1 };
let view = { ...initial }, active = null, drag = null, frame, moved = false;
const palette = { 'Pirámide':'#a24f35', 'Plaza':'#396553', 'Juego de pelota':'#805c2b', 'Conjunto':'#495d78', 'Edificio':'#6b526b' };

function svg(tag, attrs) {
  const node = document.createElementNS(NS, tag);
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
  return node;
}
function draw() {
  const rect = map.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const unit = Math.min(rect.width / 900, rect.height / 1100) * view.zoom;
  const width = rect.width / unit, height = rect.height / unit;
  frame = { left: view.x - width / 2, top: view.y - height / 2, unit };
  map.setAttribute('viewBox', [frame.left, frame.top, width, height].join(' '));
  const meters = [10, 20, 50, 100, 200, 500].reduce((best, n) =>
    Math.abs(n * unit - 90) < Math.abs(best * unit - 90) ? n : best, 10);
  document.querySelector('#scale').style.width = (meters * unit) + 'px';
  document.querySelector('#scaleText').textContent = meters + ' m';
  document.querySelectorAll('.pin').forEach(pin => pin.setAttribute('r', Math.max(2.8, 4.7 / unit)));
}
function point(clientX, clientY) {
  const rect = map.getBoundingClientRect();
  return { x: frame.left + (clientX - rect.left) / frame.unit, y: frame.top + (clientY - rect.top) / frame.unit };
}
function zoom(factor, event) {
  const old = view.zoom;
  const next = Math.max(.7, Math.min(7, old * factor));
  if (event && next !== old) {
    const p = point(event.clientX, event.clientY);
    view.x = p.x - (p.x - view.x) * old / next;
    view.y = p.y - (p.y - view.y) * old / next;
  }
  view.zoom = next;
  draw();
}
function select(site, focusMap = false) {
  active = site;
  features.querySelectorAll('.feature').forEach((g, index) => g.classList.toggle('active', sites[index] === site));
  places.querySelectorAll('button').forEach(btn => btn.classList.toggle('active', site?.name === btn.dataset.name));
  details.hidden = !site;
  dock.replaceChildren();
  if (site) {
    const title = document.createElement('h3');
    const description = document.createElement('p');
    title.textContent = site.name;
    description.textContent = site.info;
    const altitude = document.createElement("p");
    const row = Math.round(site.center[1] * (elevation.length - 1) / 1100);
    const column = Math.round(site.center[0] * (elevation[0].length - 1) / 900);
    altitude.textContent = "Cota del terreno aprox. " + elevation[row][column] + " m";
    dock.append(title, description, altitude);
    if (focusMap) {
      [view.x, view.y] = site.center;
      view.zoom = Math.max(view.zoom, 2.15);
      if (features.getAttribute('visibility') === 'hidden') document.querySelector('#outlines').click();
      draw();
    }
  }
}
function keyText(value) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}
function renderList() {
  const term = keyText(document.querySelector('#search').value.trim());
  places.replaceChildren();
  const list = sites.filter(site => keyText(site.name + ' ' + site.type).includes(term));
  list.forEach(site => {
    const button = document.createElement('button');
    const dot = document.createElement('span');
    const label = document.createElement('span');
    const name = document.createElement('strong');
    const type = document.createElement('small');
    button.className = 'place' + (active === site ? ' active' : '');
    button.dataset.name = site.name;
    button.style.setProperty('--type', palette[site.type]);
    dot.className = 'dot';
    name.textContent = site.name;
    type.textContent = site.type;
    label.append(name, type);
    button.append(dot, label);
    button.addEventListener('click', () => select(site, true));
    places.append(button);
  });
  if (!list.length) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'No se encontraron monumentos.';
    places.append(empty);
  }
}
sites.forEach(site => {
  const group = svg('g', { class: 'feature', role: 'button', tabindex: '0', 'aria-label': site.name });
  group.style.setProperty('--type', palette[site.type]);
  site.shapes.forEach(points => group.append(svg('polygon', { class: 'shape', points })));
  const pin = svg('circle', { class: 'pin', cx: site.center[0], cy: site.center[1] });
  const tooltip = svg('title', {});
  tooltip.textContent = site.name;
  group.append(pin, tooltip);
  group.addEventListener('click', () => { if (!moved) select(site); });
  group.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(site); }
  });
  features.append(group);
});
document.querySelector('#search').addEventListener('input', renderList);
document.querySelector('#dismiss').addEventListener('click', () => select(null));
document.querySelector('#plus').onclick = () => zoom(1.35);
document.querySelector('#minus').onclick = () => zoom(1 / 1.35);
document.querySelector('#home').onclick = () => { view = { ...initial }; draw(); };
document.querySelector('#sourceOpen').onclick = () => document.querySelector('#sources').showModal();
document.querySelector('#orthoLink').href = sources.ortho;
document.querySelector('#terrainLink').href = sources.terrain;
document.querySelectorAll('[data-layer]').forEach(button => {
  button.addEventListener('click', () => {
    document.querySelectorAll('[data-layer]').forEach(item => item.setAttribute('aria-pressed', item === button));
    const photo = button.dataset.layer === 'photo';
    document.querySelector('#photo').setAttribute('visibility', photo ? 'visible' : 'hidden');
    document.querySelector('#terrain').setAttribute('visibility', photo ? 'hidden' : 'visible');
    document.querySelector('#credit').textContent = photo ? sources.photoLabel : 'INEGI · Modelo de terreno de 5 m';
  });
});
document.querySelector('#outlines').addEventListener('click', event => {
  const button = event.currentTarget;
  const visible = button.getAttribute('aria-pressed') !== 'true';
  button.setAttribute('aria-pressed', visible);
  features.setAttribute('visibility', visible ? 'visible' : 'hidden');
  features.querySelectorAll('.feature').forEach(g => g.setAttribute('tabindex', visible ? '0' : '-1'));
});
map.addEventListener('wheel', e => { e.preventDefault(); zoom(e.deltaY < 0 ? 1.15 : 1 / 1.15, e); }, { passive: false });
map.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0) return;
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: view.x, cy: view.y, unit: frame.unit };
  moved = false;
});
map.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
  if (!moved && Math.hypot(dx, dy) < 4) return;
  if (!moved) map.setPointerCapture(e.pointerId);
  moved = true;
  map.classList.add('dragging');
  view.x = Math.max(0, Math.min(900, drag.cx - dx / drag.unit));
  view.y = Math.max(0, Math.min(1100, drag.cy - dy / drag.unit));
  draw();
});
function stopDrag() { drag = null; map.classList.remove('dragging'); }
window.addEventListener('pointerup', stopDrag);
map.addEventListener('pointercancel', stopDrag);
new ResizeObserver(draw).observe(map);
renderList();
draw();

