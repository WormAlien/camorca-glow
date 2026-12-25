function waterLayers(effect, add) {
  if (effect !== 'water') return;
  const { sin, cos, exp, sqrt, floor } = Math;

  function texture(scale, phase) {
    const canvas = document.createElement('canvas');
    const w = canvas.width = 760;
    const h = canvas.height = 390;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(w, h);
    const pixels = image.data;

    // Jittered focal points with a margin for the wave displacement.
    const cols = Math.ceil(w / scale) + 8;
    const rows = Math.ceil(h * 1.4 / scale) + 8;
    const points = Array.from({ length: cols * rows }, (_, i) => [
      i % cols + .5 + .39 * sin(i * 71.31 + phase),
      floor(i / cols) + .5 + .39 * cos(i * 34.57 - phase)
    ]);

    for (let y = 0; y < h; y++) {
      const v = y * 1.4 / scale;
      for (let x = 0; x < w; x++) {
        const r = (2 * x / (w - 1) - 1) ** 2 + (2 * y / (h - 1) - 1) ** 2;
        if (r >= 1) continue;
        const fade = (1 - r) ** 2 * (1 + 2 * r);
        const k = 4 * (y * w + x);
        if (!phase) {
          pixels.set([4, 54, 162, 245 * fade], k);
          continue;
        }

        const u = x / scale;
        const a = u + 4 + .24 * sin(2.7 * v + phase + sin(u * 2)) + .06 * cos(5 * u + 4 * v);
        const b = v + 4 + .23 * cos(2.9 * u - phase + sin(v * 2)) + .07 * sin(6 * v - 3 * u);
        let near = Infinity, next = Infinity;
        for (let j = floor(b) - 1; j <= floor(b) + 1; j++) {
          for (let i = floor(a) - 1; i <= floor(a) + 1; i++) {
            const p = points[j * cols + i];
            const d = (a - p[0]) ** 2 + (b - p[1]) ** 2;
            if (d < near) { next = near; near = d; }
            else if (d < next) next = d;
          }
        }

        // Narrow sunlit ridges inside a wider blue halo.
        const gap = sqrt(next) - sqrt(near);
        const light = .64 + .22 * sin(3 * u + v + phase) + .14 * cos(4 * v - u);
        const core = exp(-gap * gap * 380);
        const halo = exp(-gap * gap * 24);
        pixels[k] = 12 + 109 * core * light;
        pixels[k + 1] = 126 + 105 * core;
        pixels[k + 2] = 255;
        pixels[k + 3] = 255 * fade * light * (.64 * core + .36 * halo);
      }
    }
    ctx.putImageData(image, 0, 0);
    return `url("${canvas.toDataURL()}") center / 100% 100% no-repeat`;
  }

  const backgrounds = waterLayers.cache ??= [
    texture(100, 0), texture(106, 1), texture(82, 3), texture(65, 5)
  ];
  add(backgrounds[0], t => frame(2 * sin(t), 3 * cos(t), 1.12, 1.14, .86));
  for (let i = 0; i < 3; i++) {
    add(backgrounds[i + 1], t => {
      const p = t + i * 2 * Math.PI / 3;
      return frame(5 * sin(p) + 1.4 * cos(2 * p), 6 * cos(p),
        1.05 + .09 * cos(2 * p), 1.08 + .12 * sin(p),
        .63 - .12 * i + .21 * sin(2 * p), 6 * sin(p));
    });
  }
}
