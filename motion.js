// The same periodic paths drive both previews and the copied still frame.
function cloudLayers(add) {
  // Offset the crests and vary depth so the pools can overtake each other.
  for (const [i, color] of ['#2257ef', '#1446ec', '#6241fa', '#129dff', '#7574ff'].entries()) {
    add(color, t => {
      const a = t + 1.25 * i;
      const b = 2 * t - .9 * i;
      const depth = .5 + .5 * cos(a);
      return frame(29 * sin(a) + 7 * cos(b), 15 * cos(a) + 9 * sin(b),
        .51 + .32 * depth, .85 + .27 * sin(b), .32 + .36 * depth, 12 * sin(a));
    });
  }
}

function orbitLayers(add) {
  add('#3346ec', t => frame(0, 0, 1.2, 1, .45 + .08 * sin(2 * t)));
  for (const [i, color] of ['#12cdff', '#7650ff', '#218bff'].entries()) {
    add(color, t => {
      const a = t + i * 2 * PI / 3;
      const depth = .5 + .5 * sin(a);
      return frame(33 * cos(a), 24 * sin(a) - 9 * cos(a), .28 + .23 * depth,
        .52 + .36 * depth, .55 + .37 * depth, -22 + 16 * cos(2 * a));
    });
  }
}

function movingSilk(effect, add) {
  // Pass each fold through the light from left to right. Fade at the turn
  // so the next fold carries on in the same direction across the fabric.
  let i = 0;
  foldLayers('silk', texture => {
    const phase = i++ * 2 * PI / 3;
    add(texture, t => {
      const a = t + phase;
      const crest = .5 + .5 * cos(a);
      return frame(29 * sin(a), 11 * sin(a * 2) + 4 * cos(a), 1.14 + .16 * sin(a),
        1.04 + .28 * cos(2 * a), .17 + .82 * crest, -7 + 8 * sin(a));
    });
  });
}

function movingVeil(effect, add) {
  let i = 0;
  foldLayers('curtains', texture => {
    const side = i++ - 1;
    add(texture, t => {
      const a = t + side * 1.9;
      return frame(18 * side + 17 * sin(a), 14 * cos(2 * a), .88 + .21 * sin(a),
        1.48 + .32 * cos(a), .8 + .16 * sin(2 * a), side * 14 + 9 * sin(a));
    });
  });
}

function movingPrism(effect, add) {
  let i = 0;
  opticLayers('bars', (texture, sample) => {
    const layer = i++;
    if (layer === 0) return add(texture, sample);
    const side = layer === 1 ? 1 : -1;
    add(texture, t => frame(21 * side * sin(t), 6 * cos(t), 1.08, 1.32,
      .79 + .16 * side * cos(t), (side - 1) * 19 + 6 * sin(t)));
  });
}

function movingTide(effect, add) {
  let i = 0;
  waterLayers('water', (texture, sample) => {
    const layer = i++;
    if (layer === 0) return add(texture, sample);
    const phase = layer * 2 * PI / 3;
    add(texture, t => {
      const a = t + phase;
      return frame(11 * cos(a), 18 * sin(a), 1.36 + .2 * sin(2 * a),
        .48 + .21 * cos(a), .52 + .4 * cos(a), -8 + 6 * sin(a));
    });
  });
}
