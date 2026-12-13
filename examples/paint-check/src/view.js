// This view reads the saved, checked answers. Slider changes have no receipts.
const get = (id) => document.getElementById(id);
const snapshot = JSON.parse(get('snapshot').textContent);
const buttons = document.querySelectorAll('[data-case]');
const explanations = {
  default:
    'This text clears the target on white. Select the row to see how the same pigment behaves on the tinted surface.',
  selected:
    'The white row clears the target. This tint changes both the background and the painted ink. Testing fully opaque ink would miss the failure.',
  edge: 'Two decimal places hide the shortfall. The notice falls just below the target, even though the display reads 4.50.',
};
let row;

function swatch(id, color, fill = color) {
  const marker = document.createElement('span');
  marker.className = 'swatch';
  marker.style.background = fill;
  get(id).replaceChildren(marker, color);
}

function token(alpha) {
  return row.rgba.slice(0, 7) + alpha.toString(16).padStart(2, '0');
}

function render() {
  const alpha = get('alpha').valueAsNumber;
  const rgba = token(alpha);
  const saved = rgba === row.rgba;
  const { effective, ratio, meetsTarget } = contrast(
    rgba,
    row.surface,
    row.minimum
  );
  get('mode').textContent = saved ? 'Saved example' : 'What if · no receipt';
  get('opacity').textContent =
    alpha + '/255 · ' + ((100 * alpha) / 255).toFixed(1) + '%';
  get('alpha').setAttribute('aria-valuetext', get('opacity').textContent);
  get('sample').textContent = row.label;
  get('sample').style.color = rgba;
  get('tile').style.background = row.surface;
  swatch('source', rgba, rgba.slice(0, 7));
  swatch('background', row.surface);
  swatch('effective', effective);
  get('ratio').textContent = ratio.toFixed(2);
  get('exact').textContent =
    ratio + (meetsTarget ? ' ≥ ' : ' < ') + row.minimum;
  get('decision').textContent = meetsTarget ? 'Meets target' : 'Below target';
  get('decision').dataset.ok = String(meetsTarget);
  get('reason').textContent = saved
    ? explanations[row.state]
    : 'You changed the alpha channel. This simulation keeps the original pigment and backdrop. Reset to return to the saved example.';
  get('smallprint').textContent =
    row.label +
    ' · Only the label is tested. The decision uses the ratio before display rounding.';
  get('evidence').textContent =
    'Evidence for the saved example (' + row.required.length + ' receipts)';
}

function select(state) {
  row = snapshot.answers.find((entry) => entry.state === state);
  for (const button of buttons)
    button.setAttribute('aria-pressed', String(button.dataset.case === state));
  const links = row.required.map((id) => {
    const anchor = document.createElement('a');
    anchor.href = 'pack/' + id + '.receipt.json';
    anchor.textContent = snapshot.evidence[id].query;
    return anchor;
  });
  get('links').replaceChildren(...links);
  get('alpha').value = parseInt(row.rgba.slice(-2), 16);
  const first = Array.from({ length: 256 }, (_, i) => i).find(
    (alpha) => contrast(token(alpha), row.surface, row.minimum).meetsTarget
  );
  get('first').hidden = first === undefined;
  get('first').textContent = 'First pass · ' + first;
  get('first').onclick = () => {
    get('alpha').value = first;
    render();
  };
  render();
}

get('digest').textContent = 'sha256 ' + snapshot.pin.sha256;
get('root').textContent = 'stateRoot ' + snapshot.pin.stateRoot;
for (const button of buttons)
  button.onclick = () => select(button.dataset.case);
get('alpha').oninput = render;
get('opaque').onclick = () => {
  get('alpha').value = 255;
  render();
};
get('reset').onclick = () => select(row.state);
select('selected');
