// Adapted from Hermes pet-sprite.tsx, Copyright (c) 2025 Nous Research, MIT.
// The upstream React/store layer is replaced with local fixed row selection.
const canvas = document.getElementById('pet');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const ratio = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
const width = 160, height = Math.round(208 * width / 192);
canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
// The B atlas is pre-resampled per cell to the 160px default display size.
const image = new Image(); image.src = 'assets/spritesheet-B.webp';
// Built from the existing idle and blink frames; only the two eye areas differ.
const idleBlink = new Image(); idleBlink.src = 'assets/idle-blink.png';
let row = 0, frame = 0, activeRow = -1, drawnFrame = -1, drawnRow = -1;
let drawnBlink = false;
let idleLoops = 0;
let gazeDirection = -1;
let lastStep = performance.now(), raf = 0, wakeTimer = 0;
const counts = [7, 8, 8, 4, 5, 8, 6, 6, 6], loopMs = 1100;
function scheduleFrame(delayMs = 0) {
  if (raf || wakeTimer || document.visibilityState === 'hidden') return;
  if (delayMs > 16) { wakeTimer = setTimeout(() => { wakeTimer = 0; scheduleFrame(); }, delayMs); return; }
  raf = requestAnimationFrame(render);
}
function render(now) {
  raf = 0;
  if (document.visibilityState === 'hidden') return;
  const count = counts[row];
  if (row !== activeRow) { activeRow = row; frame = 0; lastStep = now; drawnFrame = -1; }
  const stepMs = loopMs / count;
  if (now - lastStep >= stepMs) { frame += 1; if (row === 0 && frame >= count) idleLoops += 1; lastStep = now; }
  frame %= count;
  if (!image.complete || image.naturalWidth <= 0) return;
  const displayRow = row === 0 && gazeDirection >= 0 ? 9 + Math.floor(gazeDirection / 8) : row;
  const displayFrame = row === 0 && gazeDirection >= 0 ? gazeDirection % 8 : row === 0 ? 0 : frame;
  const blink = row === 0 && gazeDirection < 0 && idleLoops % 4 === 0 && (frame === 3 || frame === 4) && idleBlink.complete && idleBlink.naturalWidth > 0;
  if (displayFrame !== drawnFrame || displayRow !== drawnRow || blink !== drawnBlink) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    if (blink) ctx.drawImage(idleBlink, 0, 0, 160, 173, 0, 0, canvas.width, canvas.height);
    else ctx.drawImage(image, displayFrame * 160, displayRow * 173, 160, 173, 0, 0, canvas.width, canvas.height);
    drawnFrame = displayFrame; drawnRow = displayRow; drawnBlink = blink;
  }
  scheduleFrame(Math.max(0, stepMs - (now - lastStep)));
}
function kick() { if (wakeTimer) { clearTimeout(wakeTimer); wakeTimer = 0; } scheduleFrame(); }
image.addEventListener('load', kick);
idleBlink.addEventListener('load', kick);
window.pet.onRow(next => { row = next; kick(); });
window.pet.onGaze(next => { gazeDirection = next; kick(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { lastStep = performance.now(); drawnFrame = -1; kick(); } });
scheduleFrame();
