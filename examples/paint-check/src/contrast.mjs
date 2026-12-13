// The station board draws straight RGBA on one flat, opaque sRGB surface.
// The shipped samples need no channel rounding. The slider simulates an
// 8-bit buffer using nearest-channel rounding for other alpha values.
function channels(value, pattern) {
  if (typeof value !== 'string' || !pattern.test(value)) {
    throw new TypeError('Invalid color ' + value);
  }
  return value
    .slice(1)
    .match(/../g)
    .map((pair) => parseInt(pair, 16));
}

function linear(byte) {
  const c = byte / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(rgb) {
  const [r, g, b] = rgb.map(linear);
  return r * 0.2126 + g * 0.7152 + b * 0.0722;
}

export function contrast(rgba, surface, minimum) {
  if (!Number.isFinite(minimum) || minimum < 1 || minimum > 21) {
    throw new RangeError('Invalid contrast target');
  }
  const ink = channels(rgba, /^#[0-9a-f]{8}$/i);
  const background = channels(surface, /^#[0-9a-f]{6}$/i);
  const a = ink[3];
  const rgb = background.map((byte, i) =>
    Math.round((ink[i] * a + byte * (255 - a)) / 255)
  );
  const fore = luminance(rgb);
  const back = luminance(background);
  const ratio = (Math.max(fore, back) + 0.05) / (Math.min(fore, back) + 0.05);
  const effective =
    '#' + rgb.map((n) => n.toString(16).padStart(2, '0')).join('');
  return { effective, ratio, meetsTarget: ratio >= minimum };
}
