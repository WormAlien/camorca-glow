function foldLayers(effect, add) {
  if (effect !== 'curtains' && effect !== 'silk') return;
  const { sin, cos, exp, min } = Math;
  const aurora = effect === 'curtains';
  const cache = foldLayers.textures ??= new Map();

  function fade(u) {
    const k = min(1, 4 * u, 4 * (1 - u));
    return k * k * (3 - 2 * k);
  }

  function bell(d) {
    return exp(-d * d);
  }

  function texture(i) {
    const canvas = document.createElement('canvas');
    const w = canvas.width = 760;
    const h = canvas.height = 390;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(w, h);
    const pixels = image.data;
    const phase = i * 2.1;
    for (let x = 0; x < w; x++) {
      const u = x / (w - 1);
      const wave = 7 * u + phase;
      const edge = fade(u);
      const hem = .61 + .12 * sin(wave) + .045 * sin(19 * u + phase);
      const strands = .5 + .24 * sin(83 * u + phase + 3 * sin(29 * u))
        + .16 * cos(233 * u + wave) + .1 * sin(470 * u + phase);
      const reach = .24 + .17 * strands + .07 * cos(33 * u + phase);
      const curve = .48 + .13 * sin(5 * u + .6 * i) + .055 * sin(10 * u + phase);
      const spread = .13 + .055 * cos(wave);

      for (let y = 0; y < h; y++) {
        const v = y / (h - 1);
        const p = 4 * (y * w + x);
        let alpha;
        if (aurora) {
          // A bright lower lip trails into uneven columns of light above it.
          const d = v - hem;
          const lip = bell(d / .047);
          const ray = bell(d / (d > 0 ? .075 : reach));
          const violet = i === 0;
          pixels[p] = (violet ? 133 : 8) + 46 * lip;
          pixels[p + 1] = (violet ? 54 : i === 1 ? 134 : 220) + 36 * lip;
          pixels[p + 2] = violet || i === 1 ? 255 : 205 + 44 * lip;
          alpha = .22 * bell(d / .25) + .24 * lip + ray * (.09 + .68 * strands ** 2);
        } else {
          // Vary the distance between neighbouring ridges along the fabric.
          const d = (v - curve) / spread;
          const ridge = bell(d / (d < 0 ? .32 : .88));
          const glint = bell((d + .08) / .15) * (.55 + .45 * cos(wave));
          const fold = bell((d - 1.24) / .42);
          pixels[p] = 20 + 22 * ridge + 56 * glint;
          pixels[p + 1] = 42 + 28 * i + 48 * ridge + 54 * glint;
          pixels[p + 2] = 204 + 51 * ridge + 38 * fold;
          alpha = .24 * bell(d / 2.1) + .49 * ridge + .32 * glint + .31 * fold;
        }
        pixels[p + 3] = 255 * edge * fade(v) * alpha;
      }
    }
    ctx.putImageData(image, 0, 0);
    return `url("${canvas.toDataURL()}") center / 100% 100% no-repeat`;
  }

  for (let i = 0; i < 3; i++) {
    const key = effect + i;
    if (!cache.has(key)) cache.set(key, texture(i));
    add(cache.get(key), t => {
      const a = t + 2.1 * i;
      if (aurora) {
        return frame((1 - i) * 11 + 6 * sin(a), (i - 1) * 7 + 4 * cos(a),
          1 + .08 * cos(a), 1 + .1 * sin(a), .78 + .13 * cos(a), 2 * sin(a));
      }
      return frame(5 * cos(a), (i - 1) * 9 + 5 * sin(a), 1.08 + .07 * sin(a),
        1 + .12 * cos(a), .74 + .14 * sin(a), -7 + 4 * cos(a));
    });
  }
}
