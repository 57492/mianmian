// Adapted from Hermes pet-sprite.tsx, Copyright (c) 2025 Nous Research, MIT.
// The upstream React/store layer is replaced with local fixed row selection.
const canvas = document.getElementById('pet');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const ratio = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
const width = 160, height = Math.round(208 * width / 192);
canvas.width = Math.round(width * ratio); canvas.height = Math.round(height * ratio);
canvas.style.width = `${width}px`; canvas.style.height = `${height}px`;
// The B atlas is pre-resampled per cell to the 160px default display size.
const imageB = new Image(); imageB.src = 'assets/spritesheet-B.webp';
const imageLarge = new Image(); imageLarge.src = 'assets/large-candidate/spritesheet-300.webp';
let row = 0, frame = 0, activeRow = -1, drawnFrame = -1, drawnRow = -1;
let gazeDirection = -1;
let oneShot = null;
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
  const large = canvas.clientWidth >= 200;
  const image = large ? imageLarge : imageB;
  if (!image.complete || image.naturalWidth <= 0) return;
  const count = counts[row];
  if (row !== activeRow) { activeRow = row; frame = 0; lastStep = now; drawnFrame = -1; }
  const stepMs = oneShot ? 225 : loopMs / count;
  let finishedId = null;
  if (oneShot) {
    // Advance from the time a frame was actually drawn: never skip the last
    // frame after a delayed RAF, image load, resize, or hidden document.
    if (oneShot.shownAt !== null && now - oneShot.shownAt >= stepMs) {
      if (frame === count - 1) {
        finishedId = oneShot.id; oneShot = null;
        row = 0; activeRow = 0; frame = 0; gazeDirection = -1;
        drawnFrame = -1; lastStep = now;
      } else { frame++; oneShot.shownAt = null; }
    }
  } else {
    if (now - lastStep >= stepMs) { frame += 1; lastStep = now; }
    frame %= count;
  }
  const cellWidth = large ? 300 : 160, cellHeight = large ? 325 : 173;
  const displayRow = row === 0 && gazeDirection >= 0 ? 9 + Math.floor(gazeDirection / 8) : row;
  const displayFrame = row === 0 && gazeDirection >= 0 ? gazeDirection % 8 : row === 0 ? 0 : frame;
  if (displayFrame !== drawnFrame || displayRow !== drawnRow) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, displayFrame * cellWidth, displayRow * cellHeight, cellWidth, cellHeight, 0, 0, canvas.width, canvas.height);
    drawnFrame = displayFrame; drawnRow = displayRow;
    if (oneShot && oneShot.shownAt === null) oneShot.shownAt = now;
  }
  if (finishedId !== null) window.pet.control('animation-finished', finishedId);
  const since = oneShot ? now - oneShot.shownAt : now - lastStep;
  scheduleFrame(Math.max(0, stepMs - since));
}
function kick() { if (wakeTimer) { clearTimeout(wakeTimer); wakeTimer = 0; } scheduleFrame(); }
imageB.addEventListener('load', kick);
imageLarge.addEventListener('load', kick);
window.pet.onRow(next => { oneShot = null; row = next; kick(); });
window.pet.onOneShot(id => {
  if (oneShot) return;
  oneShot = {id, shownAt: null}; row = 3; activeRow = 3;
  frame = 0; drawnFrame = -1; kick();
});
window.pet.onGaze(next => { gazeDirection = next; kick(); });
// A Canvas backing-store resize erases the current frame, even if its index stays the same.
window.pet.onSize(() => { drawnFrame = -1; kick(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { lastStep = performance.now(); drawnFrame = -1; if(oneShot) oneShot.shownAt=null; kick(); } });
scheduleFrame();
