const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');

let pixelsVisible = false;
let draws = 0;
let lastDraw;
const sizeHandlers = [];
const canvas = {style: {}, get clientWidth() {return parseInt(this.style.width) || 160;}, getContext: () => ({clearRect: () => {pixelsVisible = false;}, drawImage: (...args) => {pixelsVisible = true; draws++; lastDraw = args;}})};
for (const dimension of ['width', 'height']) {
  let value;
  Object.defineProperty(canvas, dimension, {get: () => value, set: next => {value = next; pixelsVisible = false;}});
}
const context = vm.createContext({
  document: {visibilityState: 'visible', getElementById: () => canvas, addEventListener: () => {}},
  window: {pet: {onRow: () => {}, onOneShot: () => {}, onGaze: () => {}, onSize: callback => {sizeHandlers.push(callback);}, onClarity: () => {}, control: () => {}}, addEventListener: () => {}},
  Image: class {complete = true; naturalWidth = 1280; addEventListener() {}},
  devicePixelRatio: 1, performance: {now: () => 0},
  requestAnimationFrame: () => 1, setTimeout: () => 1, clearTimeout: () => {},
});
vm.runInContext(fs.readFileSync(__dirname + '/sprite.js', 'utf8'), context);
vm.runInContext(fs.readFileSync(__dirname + '/controls.js', 'utf8'), context);
vm.runInContext('render(0)', context);
assert.equal(pixelsVisible, true);
for (const handler of sizeHandlers) handler(200);
assert.equal(canvas.width, 200);
assert.equal(pixelsVisible, false, 'Canvas backing-store resize clears the image');
vm.runInContext('render(200)', context);
console.log({width: canvas.width, cssWidth: canvas.style.width, draws, pixelsVisible});
assert.equal(pixelsVisible, true, 'The current frame must be repainted after resizing');
for (let width = 80; width <= 300; width++) {
  for (const handler of sizeHandlers) handler(width);
  vm.runInContext(`render(${300 + width * 200})`, context);
  assert.equal(canvas.width, width);
  assert.equal(canvas.style.width, `${width}px`);
  assert.equal(lastDraw[3], width >= 200 ? 300 : 160);
  assert.equal(lastDraw[4], width >= 200 ? 325 : 173);
  assert.equal(lastDraw[7], width, 'Destination must use the current Canvas width');
  assert.equal(pixelsVisible, true, `The image disappeared at ${width}px`);
}
console.log('All 221 slider values repaint successfully');
