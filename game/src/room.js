// The Cartographer's Vault — all drawing. One room in a single frame:
// bookshelf, fuse box, the harbour painting (the clue in plain sight), a
// stopped clock, desk and plant, the tide-dial safe, and the door with its
// chain, keypad bolt and padlock. Inventory runs along the bottom.
//
// Everything is drawn with canvas paths — no images, no fonts beyond the
// system serif — so the game plays offline from its own files and every
// screenshot is a real render of this code.

import { ITEMS } from "./puzzles.js";

export const W = 1280;
export const H = 720;

// Clickable regions of the room itself (x, y, w, h, label).
export const HOTSPOTS = [
  { id: "bookshelf", x: 64, y: 104, w: 208, h: 428, label: "Bookshelf of atlases" },
  { id: "fusebox", x: 292, y: 196, w: 52, h: 104, label: "Fuse box" },
  { id: "painting", x: 452, y: 82, w: 330, h: 252, label: "“Four Lights Keep the Harbour Count”" },
  { id: "clock", x: 826, y: 84, w: 104, h: 118, label: "Stopped clock" },
  { id: "plant", x: 286, y: 420, w: 78, h: 140, label: "Plant pot" },
  { id: "drawer", x: 392, y: 478, w: 196, h: 66, label: "Desk drawer" },
  { id: "lamp", x: 560, y: 356, w: 92, h: 112, label: "Green lamp" },
  { id: "safe", x: 688, y: 392, w: 172, h: 168, label: "Tide-dial safe" },
  { id: "rug", x: 430, y: 566, w: 360, h: 74, label: "Coastline rug" },
  { id: "keypad", x: 958, y: 286, w: 54, h: 96, label: "Door keypad" },
  { id: "chain", x: 1026, y: 238, w: 168, h: 44, label: "Chain lock" },
  { id: "padlock", x: 1086, y: 372, w: 72, h: 86, label: "Iron padlock" },
  { id: "door", x: 1026, y: 96, w: 168, h: 464, label: "The vault door" },
];

export const UI_BUTTONS = [
  { id: "hint", x: 1036, y: 14, w: 72, h: 34, label: "Hint (H)" },
  { id: "sound", x: 1116, y: 14, w: 72, h: 34, label: "Sound (N)" },
  { id: "restart", x: 1196, y: 14, w: 72, h: 34, label: "Restart (R)" },
];

const INV_Y = 664;
export function inventorySlot(i) {
  return { x: 196 + i * 118, y: INV_Y, w: 108, h: 48 };
}

// Overlay button geometry, shared with the input handler.
export const KEYPAD_KEYS = [];
for (let r = 0; r < 4; r++) {
  for (let c = 0; c < 3; c++) {
    const label = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "C", "0", "⌫"][r * 3 + c];
    KEYPAD_KEYS.push({ label, x: 520 + c * 84, y: 300 + r * 72, w: 72, h: 60 });
  }
}
export const DIAL_BUTTONS = [
  { id: "dial-left", x: 452, y: 452, w: 120, h: 52, label: "◀ turn" },
  { id: "dial-heart", x: 580, y: 452, w: 120, h: 52, label: "♥ press" },
  { id: "dial-right", x: 708, y: 452, w: 120, h: 52, label: "turn ▶" },
];
export const CLOSE_BUTTON = { id: "close", x: 828, y: 104, w: 44, h: 44, label: "✕" };
export const START_BUTTON = { id: "start", x: 490, y: 470, w: 300, h: 60, label: "Step inside" };
export const AGAIN_BUTTON = { id: "again", x: 490, y: 486, w: 300, h: 56, label: "Lock me in again" };

// ---------- small drawing helpers ----------

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function box(ctx, x, y, w, h, fill, stroke, r = 4) {
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
}

function text(ctx, str, x, y, size, colour, align = "left", weight = "") {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px Georgia, "Times New Roman", serif`.trim();
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

function star(ctx, x, y, r, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.45;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.restore();
}

// The four star groups over the lighthouses: 4 · 1 · 7 · 3.
const STAR_GROUPS = [4, 1, 7, 3];
function starGroup(ctx, cx, cy, count, scale = 1) {
  const offsets = [[0, 0], [-16, 10], [16, 10], [-8, -14], [10, -12], [-24, -4], [24, -4]];
  for (let i = 0; i < count; i++) {
    const [ox, oy] = offsets[i];
    star(ctx, cx + ox * scale, cy + oy * scale, 7 * scale, "#ffe9a8");
  }
}

function lighthouse(ctx, x, baseY, h, lit) {
  // tapered tower with bands, lamp room, and a beam when lit
  const wBot = 30, wTop = 18;
  ctx.beginPath();
  ctx.moveTo(x - wBot / 2, baseY);
  ctx.lineTo(x - wTop / 2, baseY - h);
  ctx.lineTo(x + wTop / 2, baseY - h);
  ctx.lineTo(x + wBot / 2, baseY);
  ctx.closePath();
  ctx.fillStyle = "#e8e2d4";
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.fillStyle = "#b3402e";
  for (let i = 0; i < 3; i++) ctx.fillRect(x - wBot / 2, baseY - h + 14 + i * (h / 3), wBot, h / 6);
  ctx.restore();
  box(ctx, x - 11, baseY - h - 16, 22, 16, lit ? "#ffd76a" : "#5a6675", "#2c3442", 2);
  ctx.beginPath();
  ctx.moveTo(x - 14, baseY - h - 16);
  ctx.lineTo(x, baseY - h - 30);
  ctx.lineTo(x + 14, baseY - h - 16);
  ctx.closePath();
  ctx.fillStyle = "#2c3442";
  ctx.fill();
  if (lit) {
    const grad = ctx.createLinearGradient(x, baseY - h - 8, x + 90, baseY - h + 26);
    grad.addColorStop(0, "rgba(255,215,106,.5)");
    grad.addColorStop(1, "rgba(255,215,106,0)");
    ctx.beginPath();
    ctx.moveTo(x + 8, baseY - h - 12);
    ctx.lineTo(x + 96, baseY - h + 30);
    ctx.lineTo(x + 96, baseY - h - 34);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();
  }
}

// The harbour painting, drawn at any size (wall + close-up overlay).
function paintingScene(ctx, x, y, w, h) {
  const sky = ctx.createLinearGradient(x, y, x, y + h);
  sky.addColorStop(0, "#16283f");
  sky.addColorStop(0.55, "#2c4a63");
  sky.addColorStop(0.72, "#c97b4a");
  sky.addColorStop(0.74, "#274b5e");
  sky.addColorStop(1, "#17303f");
  ctx.fillStyle = sky;
  ctx.fillRect(x, y, w, h);
  // moon
  ctx.beginPath();
  ctx.arc(x + w * 0.86, y + h * 0.16, h * 0.055, 0, Math.PI * 2);
  ctx.fillStyle = "#f4ead0";
  ctx.fill();
  // sea sparkle
  ctx.strokeStyle = "rgba(255,233,168,.35)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 26; i++) {
    const sx = x + ((i * 137) % 100) / 100 * w;
    const sy = y + h * (0.78 + ((i * 53) % 20) / 100);
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + w * 0.03, sy);
    ctx.stroke();
  }
  // headland
  ctx.beginPath();
  ctx.moveTo(x, y + h * 0.74);
  ctx.quadraticCurveTo(x + w * 0.4, y + h * 0.62, x + w, y + h * 0.74);
  ctx.lineTo(x + w, y + h * 0.8);
  ctx.lineTo(x, y + h * 0.8);
  ctx.closePath();
  ctx.fillStyle = "#1d2b33";
  ctx.fill();
  const baseY = y + h * 0.74;
  const scale = h / 220;
  for (let i = 0; i < 4; i++) {
    const lx = x + w * (0.16 + i * 0.23);
    starGroup(ctx, lx, y + h * 0.2, STAR_GROUPS[i], scale);
    lighthouse(ctx, lx, baseY, h * (0.34 + (i % 2) * 0.05), true);
  }
}

function keyIcon(ctx, cx, cy, colour, scale = 1) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = colour;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(-14, 0, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-5, 0);
  ctx.lineTo(24, 0);
  ctx.moveTo(16, 0);
  ctx.lineTo(16, 9);
  ctx.moveTo(24, 0);
  ctx.lineTo(24, 11);
  ctx.stroke();
  ctx.restore();
}

function itemIcon(ctx, item, cx, cy) {
  if (item === "brassKey") keyIcon(ctx, cx, cy, "#e3b34e");
  else if (item === "ironKey") keyIcon(ctx, cx, cy, "#aeb9c6", 1.15);
  else if (item === "screwdriver") {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.6);
    box(ctx, -26, -6, 26, 12, "#b3402e", "#6e2418", 5);
    ctx.fillStyle = "#c7d0da";
    ctx.fillRect(0, -3, 24, 6);
    ctx.restore();
  } else if (item === "fuse") {
    box(ctx, cx - 8, cy - 16, 16, 32, "#e8e2d4", "#8a7a5c", 3);
    ctx.fillStyle = "#b08a3e";
    ctx.fillRect(cx - 8, cy - 16, 16, 7);
    ctx.fillRect(cx - 8, cy + 9, 16, 7);
    ctx.strokeStyle = "#b3402e";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy - 9);
    ctx.lineTo(cx, cy + 9);
    ctx.stroke();
  } else if (item === "note") {
    box(ctx, cx - 14, cy - 17, 28, 34, "#f2e7c9", "#a68f5e", 2);
    ctx.strokeStyle = "#7a6a48";
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(cx - 9, cy - 9 + i * 7);
      ctx.lineTo(cx + 9 - (i % 2) * 5, cy - 9 + i * 7);
      ctx.stroke();
    }
  }
}

// ---------- the room ----------

function drawShell(ctx) {
  // wallpaper
  const wall = ctx.createLinearGradient(0, 0, 0, 540);
  wall.addColorStop(0, "#33506b");
  wall.addColorStop(1, "#243a4f");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, W, 540);
  ctx.fillStyle = "rgba(255,233,168,.07)";
  for (let gx = 30; gx < W; gx += 56) {
    for (let gy = 34; gy < 520; gy += 56) {
      ctx.save();
      ctx.translate(gx + ((gy / 56) % 2) * 28, gy);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    }
  }
  // wainscot + skirting
  ctx.fillStyle = "#4a3421";
  ctx.fillRect(0, 500, W, 40);
  ctx.fillStyle = "#5d422a";
  ctx.fillRect(0, 500, W, 6);
  for (let x = 24; x < W; x += 128) box(ctx, x, 508, 104, 24, "#42301e", "#5d422a", 2);
  // floorboards in perspective
  const floor = ctx.createLinearGradient(0, 540, 0, 656);
  floor.addColorStop(0, "#6b4a2c");
  floor.addColorStop(1, "#4a3018");
  ctx.fillStyle = floor;
  ctx.fillRect(0, 540, W, 116);
  ctx.strokeStyle = "rgba(30,18,8,.55)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= 10; i++) {
    const xTop = i * 128;
    const xBot = 640 + (xTop - 640) * 1.45;
    ctx.beginPath();
    ctx.moveTo(xTop, 540);
    ctx.lineTo(xBot, 656);
    ctx.stroke();
  }
  for (const y of [566, 596, 628]) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(W, y);
    ctx.stroke();
  }
  // coastline rug
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(452, 574);
  ctx.lineTo(768, 574);
  ctx.lineTo(806, 642);
  ctx.lineTo(414, 642);
  ctx.closePath();
  ctx.fillStyle = "#7a2e2e";
  ctx.fill();
  ctx.clip();
  ctx.strokeStyle = "#d9b36a";
  ctx.lineWidth = 3;
  ctx.strokeRect(452, 582, 316, 52);
  ctx.strokeStyle = "rgba(217,179,106,.8)";
  ctx.beginPath();
  ctx.moveTo(470, 618);
  ctx.bezierCurveTo(540, 588, 600, 632, 660, 600);
  ctx.bezierCurveTo(700, 580, 730, 606, 756, 596);
  ctx.stroke();
  ctx.restore();
}

const BOOK_COLOURS = ["#8c3b2e", "#2e5e4e", "#33506b", "#7a5a24", "#5b3a63", "#94502a", "#3c5a78", "#6e2f3a"];
function drawBookshelf(ctx, state) {
  box(ctx, 64, 104, 208, 428, "#3d2817", "#241708", 4);
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = 128 + shelf * 102;
    ctx.fillStyle = "#241708";
    ctx.fillRect(76, sy, 184, 84);
    let bx = 82;
    let i = 0;
    while (bx < 244) {
      const bw = 14 + ((shelf * 7 + i * 11) % 12);
      const bh = 58 + ((shelf * 13 + i * 7) % 20);
      const lean = shelf === 1 && i === 5 && !state.found.screwdriver;
      ctx.save();
      if (lean) { ctx.translate(bx, sy + 84); ctx.rotate(-0.16); ctx.translate(-bx, -(sy + 84)); }
      box(ctx, bx, sy + 84 - bh, bw, bh, BOOK_COLOURS[(shelf * 3 + i) % BOOK_COLOURS.length], "rgba(0,0,0,.4)", 1);
      ctx.fillStyle = "rgba(255,233,168,.75)";
      ctx.fillRect(bx + 2, sy + 84 - bh + 8, bw - 4, 3);
      ctx.restore();
      bx += bw + 3;
      i += 1;
    }
    ctx.fillStyle = "#54381f";
    ctx.fillRect(70, sy + 84, 196, 10);
  }
  if (!state.found.screwdriver) {
    // a glint behind the leaning atlases
    star(ctx, 196, 268, 9, "#fff3c4");
  }
}

function drawFuseBox(ctx, state) {
  box(ctx, 292, 196, 52, 104, "#39434f", "#1d242e", 4);
  text(ctx, "DOOR", 318, 214, 11, "#c7d0da", "center", "bold");
  for (let i = 0; i < 3; i++) {
    const fy = 232 + i * 24;
    const filled = i !== 1 || state.fuseInstalled;
    box(ctx, 308, fy, 20, 16, filled ? "#e8e2d4" : "#141a22", "#8a94a2", 2);
    if (filled) {
      ctx.strokeStyle = "#b3402e";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(318, fy + 2);
      ctx.lineTo(318, fy + 14);
      ctx.stroke();
    }
  }
  if (state.fuseInstalled) star(ctx, 318, 186, 8, "#9fe8a8");
}

function drawPainting(ctx) {
  box(ctx, 452, 82, 330, 252, "#6b4a1f", "#3a2808", 3);
  box(ctx, 462, 92, 310, 232, "#2c1f0c", null, 2);
  paintingScene(ctx, 470, 100, 294, 196);
  box(ctx, 502, 302, 230, 22, "#c9a44e", "#7a5c1e", 2);
  text(ctx, "FOUR LIGHTS · HARBOUR COUNT", 617, 313, 10.5, "#3a2808", "center", "bold");
}

function drawClock(ctx) {
  ctx.beginPath();
  ctx.arc(878, 140, 52, 0, Math.PI * 2);
  ctx.fillStyle = "#3d2817";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(878, 140, 44, 0, Math.PI * 2);
  ctx.fillStyle = "#efe6cf";
  ctx.fill();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.fillStyle = "#3a3428";
    ctx.fillRect(878 + Math.sin(a) * 36 - 2, 140 - Math.cos(a) * 36 - 2, 4, 4);
  }
  // stopped at 4:17
  const hourA = ((4 + 17 / 60) / 12) * Math.PI * 2;
  const minA = (17 / 60) * Math.PI * 2;
  ctx.strokeStyle = "#22201a";
  ctx.lineCap = "round";
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(878, 140);
  ctx.lineTo(878 + Math.sin(hourA) * 24, 140 - Math.cos(hourA) * 24);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(878, 140);
  ctx.lineTo(878 + Math.sin(minA) * 36, 140 - Math.cos(minA) * 36);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(878, 140, 5, 0, Math.PI * 2);
  ctx.fillStyle = "#b3402e";
  ctx.fill();
}

function drawDesk(ctx, state) {
  // plant first, beside the desk
  box(ctx, 296, 492, 58, 52, "#9c4a2e", "#5e2a18", 4);
  ctx.fillStyle = "#7a3822";
  ctx.fillRect(292, 486, 66, 12);
  ctx.strokeStyle = "#2e6e46";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  for (const [dx, dy] of [[-26, -52], [-10, -70], [8, -76], [24, -58], [0, -44]]) {
    ctx.beginPath();
    ctx.moveTo(325, 490);
    ctx.quadraticCurveTo(325 + dx * 0.5, 490 + dy * 0.6, 325 + dx, 490 + dy);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(325 + dx, 490 + dy, 12, 6, dx * 0.03, 0, Math.PI * 2);
    ctx.fillStyle = "#3d8a58";
    ctx.fill();
  }
  if (!state.found.brassKey) star(ctx, 338, 482, 8, "#ffe9a8");

  // desk body
  box(ctx, 372, 452, 300, 22, "#5d3d20", "#33200e", 3);
  box(ctx, 384, 474, 276, 82, "#4a3018", "#2c1c0a", 3);
  // papers + map on top
  box(ctx, 404, 430, 104, 24, "#efe6cf", "#a68f5e", 2);
  ctx.strokeStyle = "#7a8aa0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(412, 446);
  ctx.bezierCurveTo(440, 432, 466, 450, 498, 438);
  ctx.stroke();
  star(ctx, 486, 442, 6, "#b3402e");
  // drawer
  const dy = state.drawerOpen ? 492 : 482;
  box(ctx, 398, dy, 184, 52, state.drawerOpen ? "#6b4a2c" : "#54381f", "#2c1c0a", 3);
  if (state.drawerOpen) box(ctx, 406, dy + 6, 168, 16, "#241708", null, 2);
  ctx.beginPath();
  ctx.arc(490, dy + 30, 7, 0, Math.PI * 2);
  ctx.fillStyle = "#c9a44e";
  ctx.fill();
  if (!state.drawerOpen) {
    ctx.fillStyle = "#c7d0da";
    for (const [sx, sy] of [[406, 490], [574, 490], [406, 526], [574, 526]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // lamp with a warm pool of light
  const glow = ctx.createRadialGradient(606, 392, 10, 606, 392, 190);
  glow.addColorStop(0, "rgba(255,214,120,.34)");
  glow.addColorStop(1, "rgba(255,214,120,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(416, 202, 380, 320);
  ctx.fillStyle = "#2c3442";
  ctx.fillRect(602, 404, 8, 50);
  box(ctx, 578, 450, 56, 8, "#2c3442", null, 3);
  ctx.beginPath();
  ctx.moveTo(572, 404);
  ctx.lineTo(588, 362);
  ctx.lineTo(624, 362);
  ctx.lineTo(640, 404);
  ctx.closePath();
  ctx.fillStyle = "#1f6e4a";
  ctx.fill();
  ctx.strokeStyle = "#0f3d28";
  ctx.lineWidth = 2;
  ctx.stroke();
}

function drawSafe(ctx, state) {
  box(ctx, 688, 392, 172, 168, "#39434f", "#161d26", 8);
  box(ctx, 700, 404, 148, 144, state.safeOpen ? "#10151d" : "#46525f", "#232c38", 6);
  if (state.safeOpen) {
    // door swung aside, empty dark inside
    box(ctx, 846, 404, 26, 144, "#39434f", "#161d26", 4);
    text(ctx, "empty —", 774, 462, 17, "#7d8ea3", "center", "italic");
    text(ctx, "the key is yours", 774, 488, 17, "#7d8ea3", "center", "italic");
  } else {
    ctx.beginPath();
    ctx.arc(774, 464, 44, 0, Math.PI * 2);
    ctx.fillStyle = "#c9a44e";
    ctx.fill();
    ctx.strokeStyle = "#7a5c1e";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(774, 464, 32, 0, Math.PI * 2);
    ctx.fillStyle = "#2c3442";
    ctx.fill();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      text(ctx, String(i), 774 + Math.cos(a) * 24, 464 + Math.sin(a) * 24, 13, "#d8e2f0", "center", "bold");
    }
    const a = (state.dialValue / 10) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = "#e3b34e";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(774, 464);
    ctx.lineTo(774 + Math.cos(a) * 20, 464 + Math.sin(a) * 20);
    ctx.stroke();
    text(ctx, "TIDE DIAL", 774, 528, 12, "#aeb9c6", "center", "bold");
  }
}

function lockPlate(ctx, x, y, label, open) {
  box(ctx, x, y, 86, 24, open ? "#1f6e4a" : "#6e2f2f", "#10151d", 10);
  text(ctx, `${open ? "✓" : "🔒"} ${label}`, x + 43, y + 12, 12, "#f2f6fb", "center", "bold");
}

function drawDoor(ctx, state) {
  // frame + door
  box(ctx, 1014, 84, 192, 476, "#33200e", "#1c1006", 4);
  if (state.escaped) {
    const light = ctx.createLinearGradient(1026, 96, 1194, 560);
    light.addColorStop(0, "#fff3c4");
    light.addColorStop(1, "#e8a84e");
    ctx.fillStyle = light;
    ctx.fillRect(1026, 96, 168, 464);
    // harbour beyond
    ctx.fillStyle = "#274b5e";
    ctx.fillRect(1026, 430, 168, 130);
    lighthouse(ctx, 1150, 430, 120, true);
    starGroup(ctx, 1078, 170, 4, 0.9);
  } else {
    const doorGrad = ctx.createLinearGradient(1026, 96, 1194, 96);
    doorGrad.addColorStop(0, "#5d3d20");
    doorGrad.addColorStop(0.5, "#6e4a28");
    doorGrad.addColorStop(1, "#4a3018");
    ctx.fillStyle = doorGrad;
    ctx.fillRect(1026, 96, 168, 464);
    for (const py of [122, 300, 452]) box(ctx, 1046, py, 128, py === 300 ? 128 : 92, "rgba(0,0,0,.14)", "#33200e", 4);
    ctx.beginPath();
    ctx.arc(1052, 344, 10, 0, Math.PI * 2);
    ctx.fillStyle = "#c9a44e";
    ctx.fill();
  }
  // keypad beside the door
  box(ctx, 958, 286, 54, 96, "#232c38", "#10151d", 6);
  box(ctx, 966, 294, 38, 20, state.fuseInstalled ? "#9fe8a8" : "#39434f", null, 3);
  text(ctx, state.locks.bolt ? "OPEN" : state.fuseInstalled ? "····" : "—", 985, 304, 12, "#14202c", "center", "bold");
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      box(ctx, 966 + c * 14, 322 + r * 16, 11, 12, "#46525f", null, 2);
    }
  }
  if (!state.escaped) {
    // chain across the door
    if (!state.locks.chain) {
      ctx.strokeStyle = "#aeb9c6";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(1026, 252);
      ctx.quadraticCurveTo(1110, 286, 1194, 252);
      ctx.stroke();
      ctx.strokeStyle = "#6e7a88";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(1026, 252);
      ctx.quadraticCurveTo(1110, 286, 1194, 252);
      ctx.stroke();
      box(ctx, 1092, 262, 36, 30, "#c9a44e", "#7a5c1e", 4);
      keyIcon(ctx, 1110, 277, "#5e4510", 0.55);
    }
    // padlock on its hasp
    if (!state.locks.padlock) {
      ctx.strokeStyle = "#8a94a2";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(1122, 398, 20, Math.PI, 0);
      ctx.stroke();
      box(ctx, 1096, 396, 52, 48, "#39434f", "#161d26", 6);
      ctx.beginPath();
      ctx.arc(1122, 416, 7, 0, Math.PI * 2);
      ctx.fillStyle = "#10151d";
      ctx.fill();
      ctx.fillRect(1119, 416, 6, 14);
    }
    lockPlate(ctx, 1040, 150, "CHAIN", state.locks.chain);
    lockPlate(ctx, 1040, 182, "BOLT", state.locks.bolt);
    lockPlate(ctx, 1040, 214, "PADLOCK", state.locks.padlock);
  }
}

function drawHud(ctx, state, ui) {
  // top bar
  ctx.fillStyle = "rgba(13,19,28,.88)";
  ctx.fillRect(0, 0, W, 56);
  text(ctx, "⚓ The Cartographer's Vault", 20, 28, 24, "#f2e7c9", "left", "bold");
  const open = [state.locks.chain, state.locks.bolt, state.locks.padlock].filter(Boolean).length;
  text(ctx, `Locks open ${open} / 3`, 470, 28, 19, open === 3 ? "#9fe8a8" : "#d8e2f0", "center", "bold");
  text(ctx, `⏱ ${ui.clock}`, 640, 28, 19, "#d8e2f0", "center");
  text(ctx, `Moves ${state.moves}`, 790, 28, 17, "#93a5bd", "center");
  if (state.selected) {
    text(ctx, `In hand: ${ITEMS[state.selected].name}`, 945, 28, 16, "#ffe9a8", "center", "italic");
  }
  for (const b of UI_BUTTONS) {
    const label = b.id === "sound" ? (state.soundOn ? "Sound on" : "Muted") : b.label;
    box(ctx, b.x, b.y, b.w, b.h, ui.hover === b.id ? "#46525f" : "#2c3a4c", "#5a6e86", 8);
    text(ctx, label, b.x + b.w / 2, b.y + b.h / 2, 13, "#e8eff7", "center", "bold");
  }
  // message line
  ctx.fillStyle = "rgba(13,19,28,.9)";
  ctx.fillRect(0, 620, W, 36);
  text(ctx, state.message, W / 2, 638, 18, "#f2e7c9", "center", "italic");
  // inventory
  ctx.fillStyle = "#141c28";
  ctx.fillRect(0, 656, W, 64);
  text(ctx, "🎒 INVENTORY", 20, 688, 16, "#93a5bd", "left", "bold");
  text(ctx, "click an item, then where it belongs", 20, 706, 11.5, "#5f7189", "left", "italic");
  for (let i = 0; i < 5; i++) {
    const slot = inventorySlot(i);
    const item = state.inventory[i];
    const held = item && state.selected === item;
    box(ctx, slot.x, slot.y, slot.w, slot.h, held ? "#4a3d16" : "#1e2938", held ? "#e3b34e" : "#3c4c61", 8);
    if (item) {
      itemIcon(ctx, item, slot.x + 24, slot.y + 24);
      text(ctx, ITEMS[item].name, slot.x + 50, slot.y + 24, 12.5, held ? "#ffe9a8" : "#d8e2f0", "left", "bold");
    } else {
      text(ctx, "·", slot.x + slot.w / 2, slot.y + 24, 20, "#3c4c61", "center");
    }
  }
  text(ctx, "H hint · R restart · Esc close", 1256, 688, 13, "#5f7189", "right", "italic");
}

function drawHover(ctx, state, ui) {
  if (!ui.hover || state.overlay || !state.started || state.escaped) return;
  const spot = HOTSPOTS.find((s) => s.id === ui.hover);
  if (!spot) return;
  ctx.strokeStyle = "rgba(255,233,168,.9)";
  ctx.lineWidth = 3;
  rr(ctx, spot.x, spot.y, spot.w, spot.h, 8);
  ctx.stroke();
  const labelW = Math.max(120, spot.label.length * 9 + 24);
  const lx = Math.min(Math.max(spot.x + spot.w / 2 - labelW / 2, 8), W - labelW - 8);
  const ly = Math.max(62, spot.y - 40);
  box(ctx, lx, ly, labelW, 30, "rgba(13,19,28,.92)", "#c9a44e", 8);
  text(ctx, spot.label, lx + labelW / 2, ly + 15, 15, "#f2e7c9", "center", "bold");
}

function panel(ctx, title) {
  ctx.fillStyle = "rgba(8,12,18,.72)";
  ctx.fillRect(0, 0, W, H);
  box(ctx, 400, 92, 480, 520, "#1e2938", "#c9a44e", 14);
  text(ctx, title, W / 2, 138, 27, "#f2e7c9", "center", "bold");
  box(ctx, CLOSE_BUTTON.x, CLOSE_BUTTON.y, CLOSE_BUTTON.w, CLOSE_BUTTON.h, "#2c3a4c", "#5a6e86", 10);
  text(ctx, "✕", CLOSE_BUTTON.x + 22, CLOSE_BUTTON.y + 22, 20, "#e8eff7", "center", "bold");
}

function drawOverlay(ctx, state, ui) {
  if (!state.started) {
    ctx.fillStyle = "rgba(8,12,18,.55)";
    ctx.fillRect(0, 0, W, H);
    box(ctx, 330, 120, 620, 440, "rgba(20,28,40,.96)", "#c9a44e", 16);
    text(ctx, "⚓", W / 2, 188, 44, "#e3b34e", "center");
    text(ctx, "The Cartographer's Vault", W / 2, 248, 40, "#f2e7c9", "center", "bold");
    text(ctx, "One room. Three locks. A clue hidden in plain sight.", W / 2, 292, 20, "#b9c8da", "center", "italic");
    const lines = [
      "The chain wants a brass key. The bolt wants four digits",
      "the harbour painting is counting. The padlock wants the",
      "iron key sleeping in the tide-dial safe.",
      "",
      "Click to examine · click an item, then where it belongs",
      "H hint · R restart · N sound · Esc close",
    ];
    lines.forEach((line, i) => text(ctx, line, W / 2, 328 + i * 24, 17, "#d8e2f0", "center"));
    box(ctx, START_BUTTON.x, START_BUTTON.y, START_BUTTON.w, START_BUTTON.h, ui.hover === "start" ? "#2e8a5c" : "#1f6e4a", "#9fe8a8", 12);
    text(ctx, "▶  Step inside", W / 2, START_BUTTON.y + 30, 24, "#f2f6fb", "center", "bold");
    return;
  }
  if (state.escaped) {
    ctx.fillStyle = "rgba(8,12,18,.45)";
    ctx.fillRect(0, 0, W, H);
    box(ctx, 350, 150, 580, 410, "rgba(20,28,40,.96)", "#e3b34e", 16);
    text(ctx, "🌅", W / 2, 222, 48, "#ffe9a8", "center");
    text(ctx, "You escaped the vault!", W / 2, 286, 38, "#f2e7c9", "center", "bold");
    text(ctx, "Chain, bolt and padlock — all three undone.", W / 2, 328, 19, "#b9c8da", "center", "italic");
    text(ctx, `Time ${ui.clock}   ·   Moves ${state.moves}   ·   Hints ${state.hintsUsed}`, W / 2, 378, 21, "#d8e2f0", "center", "bold");
    text(ctx, ui.rating, W / 2, 420, 19, "#ffe9a8", "center", "italic");
    box(ctx, AGAIN_BUTTON.x, AGAIN_BUTTON.y, AGAIN_BUTTON.w, AGAIN_BUTTON.h, ui.hover === "again" ? "#2e8a5c" : "#1f6e4a", "#9fe8a8", 12);
    text(ctx, "↻  Lock me in again", W / 2, AGAIN_BUTTON.y + 28, 22, "#f2f6fb", "center", "bold");
    return;
  }
  if (!state.overlay) return;

  if (state.overlay === "painting") {
    panel(ctx, "“Four Lights Keep the Harbour Count”");
    box(ctx, 436, 168, 408, 300, "#6b4a1f", "#3a2808", 4);
    paintingScene(ctx, 448, 180, 384, 276);
    text(ctx, "Stars gather over each lighthouse, left to right.", W / 2, 508, 19, "#d8e2f0", "center", "italic");
    text(ctx, "Count them. The keypad is listening for exactly that.", W / 2, 540, 19, "#ffe9a8", "center", "bold");
  } else if (state.overlay === "keypad") {
    panel(ctx, "Door keypad — the bolt");
    box(ctx, 500, 196, 280, 64, state.fuseInstalled ? "#0f2c1c" : "#141a22", "#5a6e86", 10);
    const shown = state.locks.bolt ? "OPEN ✓"
      : state.fuseInstalled ? (state.keypadEntry.padEnd(4, "·").split("").join(" "))
      : "NO POWER";
    text(ctx, shown, W / 2, 228, 34, state.fuseInstalled ? "#9fe8a8" : "#5f7189", "center", "bold");
    for (const key of KEYPAD_KEYS) {
      box(ctx, key.x, key.y, key.w, key.h, ui.hover === `key-${key.label}` ? "#46525f" : "#2c3a4c", "#5a6e86", 10);
      text(ctx, key.label, key.x + key.w / 2, key.y + key.h / 2, 26, "#e8eff7", "center", "bold");
    }
    text(ctx, state.fuseInstalled ? "Four digits. The painting counts them." : "Dark and silent — it needs a fuse first.", W / 2, 592, 17, "#93a5bd", "center", "italic");
  } else if (state.overlay === "dial") {
    panel(ctx, "Tide-dial safe");
    ctx.beginPath();
    ctx.arc(W / 2, 330, 104, 0, Math.PI * 2);
    ctx.fillStyle = "#c9a44e";
    ctx.fill();
    ctx.strokeStyle = "#7a5c1e";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(W / 2, 330, 80, 0, Math.PI * 2);
    ctx.fillStyle = "#2c3442";
    ctx.fill();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const active = i === state.dialValue;
      text(ctx, String(i), W / 2 + Math.cos(a) * 58, 330 + Math.sin(a) * 58, active ? 30 : 21,
        active ? "#ffe9a8" : "#aeb9c6", "center", "bold");
    }
    const a = (state.dialValue / 10) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = "#e3b34e";
    ctx.lineWidth = 6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(W / 2, 330);
    ctx.lineTo(W / 2 + Math.cos(a) * 44, 330 + Math.sin(a) * 44);
    ctx.stroke();
    text(ctx, "♥", W / 2, 330, 26, "#e36a6a", "center", "bold");
    // progress pips
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(W / 2 - 34 + i * 34, 472 - 44, 9, 0, Math.PI * 2);
      ctx.fillStyle = i < state.dialStep ? "#9fe8a8" : "#3c4c61";
      ctx.fill();
    }
    for (const b of DIAL_BUTTONS) {
      box(ctx, b.x, b.y + 36, b.w, b.h, ui.hover === b.id ? "#46525f" : "#2c3a4c", "#5a6e86", 10);
      text(ctx, b.label, b.x + b.w / 2, b.y + 36 + b.h / 2, 19, "#e8eff7", "center", "bold");
    }
    text(ctx, "Turn to a number, press the heart. Three numbers, in tide order.", W / 2, 576, 17, "#93a5bd", "center", "italic");
  } else if (state.overlay === "note") {
    panel(ctx, "The tide note");
    box(ctx, 470, 200, 340, 300, "#f2e7c9", "#a68f5e", 4);
    const lines = [
      "“The vault dial remembers",
      "the tide:",
      "",
      "7,  then  2,  then  9.",
      "",
      "Press its heart each time.",
      "— M. Vane, cartographer”",
    ];
    lines.forEach((line, i) =>
      text(ctx, line, W / 2, 252 + i * 36, i === 3 ? 30 : 21, "#4a3d22", "center", i === 3 ? "bold" : "italic"));
    text(ctx, "And in the margin, smaller: “stars first.”", W / 2, 548, 17, "#93a5bd", "center", "italic");
  } else if (state.overlay === "books") {
    panel(ctx, "Atlases of vanished coasts");
    const titles = ["“The Drowned Meridian”", "“Charts of the Ninth Tide”", "“Where the Harbour Went”", "“A Coastline, Remembered Wrong”"];
    titles.forEach((t, i) => {
      box(ctx, 460, 206 + i * 74, 360, 56, BOOK_COLOURS[i * 2], "rgba(0,0,0,.4)", 4);
      text(ctx, t, W / 2, 234 + i * 74, 19, "#f2e7c9", "center", "italic");
    });
    text(ctx, "Beautiful, useless, and no longer hiding anything.", W / 2, 548, 17, "#93a5bd", "center", "italic");
  }
}

export function draw(ctx, state, ui) {
  ctx.clearRect(0, 0, W, H);
  drawShell(ctx);
  drawBookshelf(ctx, state);
  drawFuseBox(ctx, state);
  drawPainting(ctx);
  drawClock(ctx);
  drawDesk(ctx, state);
  drawSafe(ctx, state);
  drawDoor(ctx, state);
  drawHud(ctx, state, ui);
  drawHover(ctx, state, ui);
  drawOverlay(ctx, state, ui);
}
