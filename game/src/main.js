// The Cartographer's Vault — browser shell: input, sound, timer, and the
// screenshot poses (?shot=cover|room|keypad|escape) that main.ts renders.
//
// Rules live in puzzles.js, drawing in room.js; this file only wires them
// to the mouse, the keyboard and a small WebAudio synth (no audio files).

import {
  freshState, clickHotspot, clickItem, pressKeypad, turnDial,
  pressDialHeart, nextHint,
} from "./puzzles.js";
import {
  draw, HOTSPOTS, UI_BUTTONS, KEYPAD_KEYS, DIAL_BUTTONS,
  CLOSE_BUTTON, START_BUTTON, AGAIN_BUTTON, inventorySlot, W, H,
} from "./room.js";

const canvas = document.getElementById("room");
const ctx = canvas.getContext("2d");
const params = new URLSearchParams(location.search);
const shot = params.get("shot");

let state = freshState();
let hover = null;
let startedAt = null;   // ms timestamp of the first step inside
let frozenClock = null; // screenshot poses pin the clock

function clockText() {
  if (frozenClock) return frozenClock;
  if (!startedAt) return "0:00";
  const secs = Math.floor((Date.now() - startedAt) / 1000);
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
}

function rating() {
  if (state.hintsUsed === 0 && state.moves <= 24) return "★ Harbourmaster — no hints, hardly a wasted click.";
  if (state.hintsUsed <= 2) return "★ Chart-reader — the room barely kept its secrets.";
  return "★ Survivor — out is out, and the harbour is yours.";
}

function render() {
  draw(ctx, state, { hover, clock: clockText(), rating: rating() });
}

// ---- tiny synth: clicks, clunks and a small escape arpeggio ----
let audio = null;
function tone(freq, dur, type = "sine", gain = 0.12, when = 0) {
  if (!state.soundOn) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime + when;
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(audio.destination);
    osc.start(t);
    osc.stop(t + dur);
  } catch { /* sound is decoration; never break the game for it */ }
}
function soundFor(event) {
  if (event === "pickup") { tone(880, 0.12); tone(1320, 0.16, "sine", 0.1, 0.08); }
  else if (event === "unlock" || event === "open") { tone(196, 0.22, "square", 0.08); tone(392, 0.3, "triangle", 0.12, 0.1); }
  else if (event === "denied" || event === "dead") tone(140, 0.2, "sawtooth", 0.06);
  else if (event === "escape") [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.4, "triangle", 0.12, i * 0.13));
  else tone(660, 0.06, "sine", 0.05);
}

// ---- hit testing ----
function toCanvas(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}
const inside = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

// What is under the pointer right now, as an action id. Overlay controls
// win over the room; the door's chain and padlock win over the door.
function hitAt(p) {
  if (!state.started) return inside(p, START_BUTTON) ? "start" : null;
  if (state.escaped) return inside(p, AGAIN_BUTTON) ? "again" : null;
  if (state.overlay) {
    if (inside(p, CLOSE_BUTTON)) return "close";
    if (state.overlay === "keypad") {
      const key = KEYPAD_KEYS.find((k) => inside(p, k));
      if (key) return `key-${key.label}`;
    }
    if (state.overlay === "dial") {
      const btn = DIAL_BUTTONS.find((b) => inside(p, { ...b, y: b.y + 36 }));
      if (btn) return btn.id;
    }
    return "panel";
  }
  for (const b of UI_BUTTONS) if (inside(p, b)) return b.id;
  for (let i = 0; i < state.inventory.length; i++) {
    if (inside(p, inventorySlot(i))) return `item-${state.inventory[i]}`;
  }
  const spot = HOTSPOTS.find((s) => inside(p, s));
  return spot ? spot.id : null;
}

function restart() {
  const soundOn = state.soundOn;
  state = freshState();
  state.soundOn = soundOn;
  startedAt = null;
  frozenClock = null;
  render();
}

function act(action) {
  if (!action || action === "panel") return;
  if (action === "start") {
    state.started = true;
    startedAt = Date.now();
    soundFor("open");
  } else if (action === "again" || action === "restart") {
    restart();
    return;
  } else if (action === "close") {
    state.overlay = null;
    soundFor("press");
  } else if (action === "hint") {
    state.hintsUsed += 1;
    state.message = nextHint(state);
    soundFor("press");
  } else if (action === "sound") {
    state.soundOn = !state.soundOn;
    if (state.soundOn) soundFor("press");
  } else if (action.startsWith("key-")) {
    const label = action.slice(4);
    if (label === "C") { state.keypadEntry = ""; soundFor("press"); }
    else if (label === "⌫") { state.keypadEntry = state.keypadEntry.slice(0, -1); soundFor("press"); }
    else soundFor(pressKeypad(state, label));
  } else if (action === "dial-left") { turnDial(state, -1); soundFor("press"); }
  else if (action === "dial-right") { turnDial(state, 1); soundFor("press"); }
  else if (action === "dial-heart") soundFor(pressDialHeart(state));
  else if (action.startsWith("item-")) soundFor(clickItem(state, action.slice(5)));
  else soundFor(clickHotspot(state, action));
  render();
}

canvas.addEventListener("pointermove", (event) => {
  hover = hitAt(toCanvas(event));
  canvas.style.cursor = hover && hover !== "panel" ? "pointer" : "default";
  render();
});
canvas.addEventListener("pointerleave", () => { hover = null; render(); });
canvas.addEventListener("click", (event) => act(hitAt(toCanvas(event))));

window.addEventListener("keydown", (event) => {
  const k = event.key.toLowerCase();
  if (!state.started && (k === "enter" || k === " ")) { act("start"); return; }
  if (k === "escape") { state.overlay = null; render(); return; }
  if (k === "h") act("hint");
  else if (k === "r") restart();
  else if (k === "n") act("sound");
  else if (state.overlay === "keypad" && /^[0-9]$/.test(k)) act(`key-${k}`);
  else if (state.overlay === "dial" && k === "arrowleft") act("dial-left");
  else if (state.overlay === "dial" && k === "arrowright") act("dial-right");
  else if (state.overlay === "dial" && (k === "enter" || k === " ")) act("dial-heart");
});

// ---- screenshot poses: deterministic states for main.ts to render ----
function pose(name) {
  state = freshState();
  frozenClock = "3:47";
  if (name === "cover") {
    // intro panel over the untouched room
  } else if (name === "room") {
    state.started = true;
    state.inventory = ["screwdriver", "brassKey", "note"];
    state.found = { screwdriver: true, brassKey: true, fuse: true, note: true, ironKey: false };
    state.drawerOpen = true;
    state.fuseInstalled = true;
    state.moves = 9;
    state.message = "The keypad glows green now. Four harbour lights are counting something…";
    hover = "painting";
  } else if (name === "keypad") {
    state.started = true;
    state.inventory = ["screwdriver", "brassKey", "note", "ironKey"];
    state.found = { screwdriver: true, brassKey: true, fuse: true, note: true, ironKey: true };
    state.drawerOpen = true;
    state.fuseInstalled = true;
    state.safeOpen = true;
    state.locks.chain = true;
    state.overlay = "keypad";
    state.keypadEntry = "41";
    state.moves = 17;
    state.message = "Two digits in. The stars over the lighthouses said 4 · 1 · …";
  } else if (name === "escape") {
    state.started = true;
    state.escaped = true;
    state.inventory = ["screwdriver", "brassKey", "note", "ironKey"];
    state.found = { screwdriver: true, brassKey: true, fuse: true, note: true, ironKey: true };
    state.drawerOpen = true;
    state.fuseInstalled = true;
    state.safeOpen = true;
    state.locks = { chain: true, bolt: true, padlock: true };
    state.moves = 21;
    frozenClock = "4:12";
    state.message = "Chain, bolt and padlock all undone. The vault lets you go.";
  }
  render();
}

if (shot) {
  document.body.classList.add("shot");
  pose(shot);
}
else {
  render();
  setInterval(() => { if (state.started && !state.escaped) render(); }, 500);
}
