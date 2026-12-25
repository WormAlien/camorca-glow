function opticLayers(effect, add) {
  if (effect !== 'rays' && effect !== 'bars') return;
  const { sin, cos } = Math;
  const fan = effect === 'rays';
  const cache = opticLayers.textures || (opticLayers.textures = new Map());

  function fade(v) {
    const u = Math.max(0, Math.min(1, v));
    return u * u * (3 - 2 * u);
  }

  // Each beam is [angle in radians or diagonal offset, spread, intensity].
  function texture(group, beams) {
    const key = effect + group;
    if (cache.has(key)) return cache.get(key);
    const canvas = document.createElement('canvas');
    const w = canvas.width = 456;
    const h = canvas.height = 234;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(w, h);
    const pixels = image.data;
    let p = 0;
    for (let j = 0; j < h; j++) {
      const y = 2 * j / (h - 1) - 1;
      const rise = .26 - y;
      for (let i = 0; i < w; i++) {
        const x = 2 * i / (w - 1) - 1;
        const edge = fade((1 - x * x - y * y) * 1.45);
        if (!edge || (fan && rise <= 0)) {
          p += 4;
          continue;
        }
        const axis = fan ? Math.atan2(1.95 * x, rise) : x + .51 * y;
        let light = 0;
        for (const [center, spread, power] of beams) {
          const d = (axis - center) / spread;
          light += power * Math.exp(-d * d);
        }
        if (fan) {
          const distance = Math.hypot(1.95 * x, rise);
          const blue = fade(distance * .72);
          pixels[p++] = 93 - 66 * blue;
          pixels[p++] = 221 - 122 * blue;
          pixels[p++] = 255;
          pixels[p++] = 255 * light * edge * fade(rise * 4) * (.98 - .36 * blue);
        } else {
          const violet = fade(.48 + .62 * x + .32 * y);
          pixels[p++] = 23 + 113 * violet * violet;
          pixels[p++] = 177 - 122 * violet;
          pixels[p++] = 255;
          pixels[p++] = 255 * light * edge;
        }
      }
    }
    ctx.putImageData(image, 0, 0);
    const background = `url(${canvas.toDataURL()}) center / 100% 100% no-repeat`;
    cache.set(key, background);
    return background;
  }

  if (fan) {
    add('radial-gradient(ellipse 50% 48%, #39bdffbc, #147aff70 42%, #293aff24 70%, transparent)',
      t => frame(2 * sin(t), -6, 1 + .06 * cos(t), .96, .79 + .09 * sin(t), 0));
    // Keep the source at y = 63% as the fans open and close.
    add(texture(0, [[-1.17,.14,.67], [-.72,.19,.85], [-.13,.14,.63], [.46,.22,.86], [1.04,.16,.76]]),
      t => frame(0, -1.3 * sin(t), 1.08 + .12 * cos(t), 1 + .1 * sin(t), .73 + .12 * cos(t), 0));
    add(texture(1, [[-1.32,.061,.64], [-.96,.072,.91], [-.46,.085,.76], [.16,.065,.72], [.75,.09,.88], [1.27,.08,.71]]),
      t => frame(0, 0, 1.05 + .14 * sin(t + .7), 1, .6 + .16 * sin(t - .8), 0));
  } else {
    add('radial-gradient(ellipse 48% 46% at 48% 50%, #345cffaa, #4724ed44 56%, transparent)',
      t => frame(5 * sin(t), 2 * cos(t), 1.08, .96, .66 + .1 * cos(t), 0));
    add(texture(0, [[-.61,.145,.64], [-.16,.17,.89], [.36,.13,.86], [.76,.17,.62]]),
      t => frame(5 * sin(t), 0, 1, 1, .73 + .11 * cos(t), 0));
    add(texture(1, [[-.84,.074,.52], [-.39,.071,.77], [.09,.093,.84], [.55,.057,.73]]),
      t => frame(4 * sin(t + 1.35), 0, 1, 1, .62 + .14 * sin(t), 0));
  }
}
