// Entry point: boot the canvas, run the frame loop, expose the live session
// for automated play-testing as window.__garden.
import { createNewGame } from './state.js';
import { drawGame, VIEW_W, VIEW_H } from './render.js';
import { attachInput } from './input.js';
import { updateParticles } from './beds.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

// One mutable holder so input handlers always see the current state object,
// even after a restart replaces it.
const session = { state: createNewGame() };
attachInput(canvas, session);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  updateParticles(session.state, dt);
  drawGame(ctx, session.state, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test hook: headless play-tests drive the game through this handle.
window.__garden = session;
