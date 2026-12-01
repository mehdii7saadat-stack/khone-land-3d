'use strict';

(() => {
  const canvas = document.querySelector('#model');
  const context = canvas.getContext('2d');
  const rotation = document.querySelector('#angle');
  const zoom = document.querySelector('#zoom');
  const title = document.querySelector('#model-title');
  const choices = document.querySelector('#model-units');
  const walls = {
    stone: ['#f5e9d4', '#d2c2a8', '#b9b29d'],
    glass: ['#d6e5e2', '#91b0ad', '#6e9593'],
    wood: ['#d5a77f', '#b4835a', '#8e674e'],
  };
  const floors = ['همکف', 'طبقهٔ اول', 'طبقهٔ دوم', 'طبقهٔ سوم', 'طبقهٔ چهارم'];
  let model;
  let selected = 0;
  let angle = 35;
  let drag;
  let frame;

  function render() {
    frame = null;
    if (!model || !context) return;
    const { width, height } = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * ratio);
    const pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
    if (canvas.height !== pixelHeight) canvas.height = pixelHeight;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, width, height);

    const floorHeight = model.floors > 3 ? 49 : 69;
    const radians = angle * Math.PI / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    const scale = Math.min(width / 755, height / 418) * zoom.value / 100;
    const faces = [];

    function project([x, y, z]) {
      const depth = x * sin + z * cos;
      return [
        width * .5 + (x * cos - z * sin) * scale,
        height * .64 + (.51 * depth - .86 * y) * scale,
        depth + .59 * y,
      ];
    }

    function face(points, fill, stroke, layer) {
      const polygon = points.map(project);
      const depth = layer ?? polygon.reduce((sum, point) => sum + point[2], 0) / polygon.length;
      faces.push({ polygon, fill, stroke, depth });
    }

    function ground(x, z, w, d, y, color, layer) {
      face([[x, y, z], [x + w, y, z], [x + w, y, z + d], [x, y, z + d]], color, undefined, layer);
    }

    function box(x, y, z, w, h, d, [top, front, side]) {
      const a = [x, y, z], b = [x + w, y, z], c = [x + w, y, z + d], e = [x, y, z + d];
      const A = [x, y + h, z], B = [x + w, y + h, z], C = [x + w, y + h, z + d], E = [x, y + h, z + d];
      face([A, B, C, E], top);
      if (cos < 0) face([a, b, B, A], front);
      else face([c, e, E, C], front);
      if (sin >= 0) face([b, c, C, B], side);
      else face([e, a, A, E], side);
    }

    ground(-295, -157, 590, 342, -22, '#acbca3', -10004);
    ground(-287, -149, 574, 326, -19, '#c2d0b3', -10003);
    ground(-282, 151, 565, 20, -18, '#e2d5b9', -10002);
    ground(226, -140, 27, 295, -18, '#e2d5b9', -10001);
    ground(-model.width / 2 - 22, -model.depth / 2 - 19, model.width + 44, model.depth + 38, -16, '#ded5bd', -10000);
    if (model.landscape === 'pool') {
      ground(-148, 103, 235, 44, -15, '#e5e0c8', -9999);
      ground(-140, 109, 219, 32, -14, '#6aaeb2', -9998);
      ground(-136, 113, 211, 2, -13, '#a8d7d0', -9997);
    } else {
      const color = model.landscape === 'court' ? '#d9cdb7' : '#9db395';
      for (let x = -160; x < 166; x += 38) ground(x, 107, 30, 26, -15, color, -9998);
    }

    for (let floor = 0; floor < model.floors; floor++) {
      const y = floor * floorHeight - 15;
      const w = model.width - floor * model.step;
      const x = -w / 2 + floor * model.step * .12;
      const z = -model.depth / 2;
      const active = floor === selected;
      const band = active ? ['#dff6cf', '#86b68c', '#5a9579'] : ['#f5eee0', '#d5d4c6', '#b7c0b3'];
      box(x, y, z, w, floorHeight - 6, model.depth, active ? ['#b2d8ab', '#95bda1', '#77a68b'] : walls[model.tone]);
      box(x - 6, y + floorHeight - 6, z - 7, w + 12, 6, model.depth + 14, band);

      const columns = model.tone === 'glass' ? 5 : 6;
      const columnWidth = (w - 24) / columns;
      const glass = active ? '#274e43' : '#557372';
      const front = cos < 0 ? z - .8 : z + model.depth + .8;
      for (let index = 0; index < columns; index++) {
        const left = x + 12 + index * columnWidth;
        const right = left + columnWidth - 8;
        const bottom = y + 9;
        const top = y + floorHeight - 13;
        face([[left, bottom, front], [right, bottom, front], [right, top, front], [left, top, front]], glass, '#d6e3d3');
        face([[left + 3, bottom + 2, front], [left + 7, bottom + 2, front], [left + 13, top - 2, front], [left + 10, top - 2, front]], '#adcac390');
      }

      const side = sin >= 0 ? x + w + .8 : x - .8;
      for (let offset = 14; offset < model.depth - 28; offset += 43) {
        face([[side, y + 10, z + offset], [side, y + 10, z + offset + 27], [side, y + floorHeight - 12, z + offset + 27], [side, y + floorHeight - 12, z + offset]], glass, '#d6e3d3');
      }
    }

    const roof = model.floors * floorHeight - 15;
    box(-34, roof, -38, 77, 18, 54, ['#c5d5c2', '#8ca196', '#738d83']);
    if (model.tone === 'glass') box(-12, roof + 18, -26, 13, 27, 12, ['#dce4dc', '#a8b8b2', '#8aa298']);
    const trees = [[-234,-91,59], [230,-71,69], [-252,70,83], [258,87,64], [-223,144,63], [175,144,56]];
    for (const [x, z, size] of trees) {
      box(x - 3, -18, z - 3, 6, 40, 6, ['#927e5d', '#79644b', '#64523e']);
      const tip = [x, size, z];
      const ring = [[x - 19, 16, z], [x, 13, z + 24], [x + 23, 16, z], [x, 15, z - 24]];
      ring.forEach((point, index) => face([point, ring[(index + 1) % ring.length], tip], index % 2 ? '#749677' : '#8bac83'));
    }

    faces.sort((first, second) => first.depth - second.depth);
    for (const { polygon, fill, stroke } of faces) {
      const [start, ...points] = polygon;
      context.beginPath();
      context.moveTo(start[0], start[1]);
      for (const [x, y] of points) context.lineTo(x, y);
      context.closePath();
      context.fillStyle = fill;
      context.fill();
      if (stroke) {
        context.strokeStyle = stroke;
        context.lineWidth = .65;
        context.stroke();
      }
    }
  }

  function scheduleRender() {
    if (frame == null) frame = requestAnimationFrame(render);
  }

  function setAngle(value) {
    angle = (value % 360 + 360) % 360;
    rotation.value = Math.floor(angle);
    scheduleRender();
  }

  function reset() {
    zoom.value = 100;
    setAngle(35);
  }

  function selectFloor(index) {
    selected = index;
    choices.querySelectorAll('button').forEach((button, floor) => button.setAttribute('aria-pressed', String(floor === index)));
    canvas.setAttribute('aria-label', `مدل سه‌بعدی ${title.textContent}، ${floors[index]} انتخاب شده است`);
    scheduleRender();
  }

  function show(property) {
    model = property.model;
    title.textContent = property.title;
    choices.replaceChildren(...floors.slice(0, model.floors).map((label, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => selectFloor(index));
      return button;
    }));
    selectFloor(model.floor);
    reset();
  }

  rotation.addEventListener('input', () => setAngle(Number(rotation.value)));
  zoom.addEventListener('input', scheduleRender);
  document.querySelector('#reset').addEventListener('click', reset);
  canvas.addEventListener('pointerdown', (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    drag = { start: event.clientX, angle };
    canvas.setPointerCapture(event.pointerId);
  });
  canvas.addEventListener('pointermove', (event) => {
    if (event.isPrimary && drag) setAngle(drag.angle + (event.clientX - drag.start) * .75);
  });
  canvas.addEventListener('lostpointercapture', () => { drag = undefined; });
  new ResizeObserver(scheduleRender).observe(canvas);
  window.KhoneViewer = { show };
})();
