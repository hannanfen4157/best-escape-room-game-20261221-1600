// The Cartographer's Vault — puzzle state and rules.
//
// One room, three locks on the door, and a chain of small discoveries that
// feeds them:
//
//   bookshelf  -> screwdriver        (hidden behind the atlases)
//   plant pot  -> brass key          (opens the door's CHAIN)
//   desk drawer (screwdriver) -> fuse + tide note ("dial 7, then 2, then 9")
//   fuse box   -> power for the keypad
//   painting   -> four harbour lights, star groups 4 · 1 · 7 · 3 (the clue
//                 hidden in plain sight) -> keypad code 4173 (the BOLT)
//   safe dial  -> 7, 2, 9 -> iron key (opens the PADLOCK)
//   door       -> chain + bolt + padlock all open -> escape
//
// This module is pure logic: no canvas, no DOM, no clock of its own, so the
// headless play-test in main.ts can drive the exact same rules the browser
// uses and prove the room is solvable end to end.

export const KEYPAD_CODE = "4173";
export const DIAL_SEQUENCE = [7, 2, 9];

export const ITEMS = {
  screwdriver: { name: "Screwdriver", blurb: "Flat-head, paint on the handle." },
  brassKey: { name: "Brass key", blurb: "Small, warm, stamped with a wave." },
  fuse: { name: "Ceramic fuse", blurb: "Intact. The fuse box is missing one." },
  note: { name: "Tide note", blurb: "“The vault dial remembers the tide: 7, then 2, then 9. Press its heart each time.”" },
  ironKey: { name: "Iron key", blurb: "Heavy. It smells of the safe's dark." },
};

export function freshState() {
  return {
    started: false,
    escaped: false,
    inventory: [],          // item ids, in the order found
    selected: null,         // item id currently in hand
    found: { screwdriver: false, brassKey: false, fuse: false, note: false, ironKey: false },
    drawerOpen: false,
    fuseInstalled: false,
    safeOpen: false,
    locks: { chain: false, bolt: false, padlock: false }, // true = open
    overlay: null,          // null | "painting" | "keypad" | "dial" | "note" | "books"
    keypadEntry: "",
    dialValue: 0,
    dialStep: 0,            // how many of DIAL_SEQUENCE are confirmed
    message: "The door shut behind you with three different sounds.",
    moves: 0,
    hintsUsed: 0,
    soundOn: true,
  };
}

function say(state, text) {
  state.message = text;
  return text;
}

function give(state, item) {
  if (!state.found[item]) {
    state.found[item] = true;
    state.inventory.push(item);
  }
}

export function allLocksOpen(state) {
  return state.locks.chain && state.locks.bolt && state.locks.padlock;
}

// The contextual hint ladder: always points at the earliest unfinished step,
// so a stuck player is never told something they have already done.
export function nextHint(state) {
  if (!state.found.screwdriver) return "Hint: the atlases on the bookshelf lean at an odd angle. Look behind them.";
  if (!state.found.brassKey) return "Hint: something glints in the plant pot by the desk.";
  if (!state.drawerOpen) return "Hint: the desk drawer is screwed shut. You are holding the answer — select it, then click the drawer.";
  if (!state.fuseInstalled) return "Hint: the fuse box on the left wall is missing exactly what the drawer gave you.";
  if (!state.locks.bolt) return "Hint: four harbour lights hang over the desk. Count the stars above each one, left to right.";
  if (!state.safeOpen) return "Hint: the tide note knows the safe dial's three numbers. Turn, press the heart, repeat.";
  if (!state.locks.chain) return "Hint: the brass key fits the door's chain. Select it, then click the chain.";
  if (!state.locks.padlock) return "Hint: the iron key from the safe fits the padlock. Select it, then click the padlock.";
  return "Hint: every lock is open. The door is only a door now — click it.";
}

// One click on a named hotspot. Returns a short event tag the shell can use
// for sound ("pickup", "unlock", "denied", "open", "escape", "look", ...).
export function clickHotspot(state, spot) {
  state.moves += 1;
  const held = state.selected;

  switch (spot) {
    case "bookshelf": {
      if (!state.found.screwdriver) {
        give(state, "screwdriver");
        say(state, "Behind the atlases: a screwdriver. Somebody hid it like a bookmark.");
        return "pickup";
      }
      state.overlay = "books";
      say(state, "Atlases of coasts that no longer exist. The spines spell nothing. Probably.");
      return "look";
    }
    case "plant": {
      if (!state.found.brassKey) {
        give(state, "brassKey");
        say(state, "Buried in the plant pot: a small brass key, stamped with a wave.");
        return "pickup";
      }
      say(state, "The plant is plastic. The soil, pointedly, is real.");
      return "look";
    }
    case "drawer": {
      if (state.drawerOpen) {
        say(state, "The drawer holds only dust in the shape of a fuse and a note.");
        return "look";
      }
      if (held === "screwdriver") {
        state.drawerOpen = true;
        give(state, "fuse");
        give(state, "note");
        state.selected = null;
        say(state, "Four screws sigh out. Inside: a ceramic fuse and a folded tide note.");
        return "open";
      }
      say(state, "The drawer is screwed shut — four flat-head screws, smug as buttons.");
      return "denied";
    }
    case "fusebox": {
      if (state.fuseInstalled) {
        say(state, "The fuse hums. Somewhere, a keypad is awake and listening.");
        return "look";
      }
      if (held === "fuse") {
        state.fuseInstalled = true;
        state.selected = null;
        state.inventory = state.inventory.filter((i) => i !== "fuse");
        say(state, "The fuse seats with a click. The keypad by the door lights up green.");
        return "unlock";
      }
      say(state, "A fuse box with one empty slot, labelled in pencil: “door”.");
      return "denied";
    }
    case "painting": {
      state.overlay = "painting";
      say(state, "“Four Lights Keep the Harbour Count.” Stars gather over each lighthouse.");
      return "look";
    }
    case "clock": {
      say(state, "The clock stopped at 4:17. Or 17:04, if the cartographer was feeling continental.");
      return "look";
    }
    case "lamp": {
      say(state, "A green-shaded lamp. It makes the desk look like a place where maps confess.");
      return "look";
    }
    case "rug": {
      say(state, "The rug charts a coastline. Under it: floorboards, and one disappointed moth.");
      return "look";
    }
    case "safe": {
      if (state.safeOpen) {
        say(state, "The safe is open and empty, its secret already in your pocket.");
        return "look";
      }
      state.overlay = "dial";
      say(state, "A tide-dial safe: one dial, ten numbers, and a brass heart to press.");
      return "look";
    }
    case "keypad": {
      state.overlay = "keypad";
      state.keypadEntry = "";
      say(state, state.fuseInstalled
        ? "The keypad glows. Four digits stand between you and the bolt."
        : "The keypad is dark. No power, no opinions.");
      return "look";
    }
    case "chain": {
      if (state.locks.chain) { say(state, "The chain hangs open, defeated and decorative."); return "look"; }
      if (held === "brassKey") {
        state.locks.chain = true;
        state.selected = null;
        say(state, "The brass key turns like it was oiled yesterday. The CHAIN falls open.");
        return "unlock";
      }
      say(state, "A chain across the door, with a small brass lock stamped with a wave.");
      return "denied";
    }
    case "padlock": {
      if (state.locks.padlock) { say(state, "The padlock dangles open on its hasp."); return "look"; }
      if (held === "ironKey") {
        state.locks.padlock = true;
        state.selected = null;
        say(state, "The iron key groans, then gives. The PADLOCK springs open.");
        return "unlock";
      }
      say(state, "A heavy iron padlock. Whatever opens it is heavy too, and hidden.");
      return "denied";
    }
    case "door": {
      if (allLocksOpen(state)) {
        state.escaped = true;
        say(state, "Chain, bolt and padlock all undone. The vault lets you go.");
        return "escape";
      }
      const shut = [
        state.locks.chain ? null : "chain",
        state.locks.bolt ? null : "keypad bolt",
        state.locks.padlock ? null : "padlock",
      ].filter(Boolean).join(", ");
      say(state, `The door holds fast. Still shut: ${shut}.`);
      return "denied";
    }
    default:
      return "look";
  }
}

// Keypad digit press. Returns "unlock" | "denied" | "press" | "dead".
export function pressKeypad(state, digit) {
  if (!state.fuseInstalled) {
    say(state, "Dead keys. The keypad needs power before it needs numbers.");
    return "dead";
  }
  if (state.locks.bolt) return "press";
  state.keypadEntry = (state.keypadEntry + digit).slice(-4);
  if (state.keypadEntry.length < 4) return "press";
  if (state.keypadEntry === KEYPAD_CODE) {
    state.locks.bolt = true;
    state.overlay = null;
    say(state, "4 · 1 · 7 · 3 — the harbour count. The BOLT slides back with a thunk.");
    return "unlock";
  }
  state.keypadEntry = "";
  say(state, "A flat buzz. The harbour keeps its count to itself — look at the painting again.");
  return "denied";
}

// Turn the safe dial by `delta` (wraps 0..9).
export function turnDial(state, delta) {
  state.dialValue = ((state.dialValue + delta) % 10 + 10) % 10;
  return state.dialValue;
}

// Press the dial's brass heart to confirm the current number.
export function pressDialHeart(state) {
  if (state.safeOpen) return "open";
  if (state.dialValue === DIAL_SEQUENCE[state.dialStep]) {
    state.dialStep += 1;
    if (state.dialStep >= DIAL_SEQUENCE.length) {
      state.safeOpen = true;
      state.overlay = null;
      give(state, "ironKey");
      say(state, "7, 2, 9 — the tide turns, the safe swings open. Inside: a heavy IRON KEY.");
      return "unlock";
    }
    say(state, `A deep click — ${state.dialStep} of 3. The dial wants the next number of the tide.`);
    return "press";
  }
  state.dialStep = 0;
  say(state, "A dull clunk and the mechanism resets. The tide note knows the order.");
  return "denied";
}

// Clicking an inventory slot: select / deselect / read the note.
export function clickItem(state, item) {
  if (!state.inventory.includes(item)) return "look";
  if (item === "note") {
    state.overlay = "note";
    say(state, ITEMS.note.blurb);
    return "look";
  }
  state.selected = state.selected === item ? null : item;
  say(state, state.selected
    ? `${ITEMS[item].name} in hand. ${ITEMS[item].blurb} Now click where it belongs.`
    : `${ITEMS[item].name} back in your pocket.`);
  return "press";
}

// A scripted solve, used by the headless play-test: drives the real rules
// above from a fresh room to the open door and reports every step.
export function solveScript() {
  const s = freshState();
  s.started = true;
  const log = [];
  const step = (label, fn) => { const r = fn(); log.push(`${label}:${r}`); };
  step("bookshelf", () => clickHotspot(s, "bookshelf"));
  step("plant", () => clickHotspot(s, "plant"));
  step("hold-screwdriver", () => clickItem(s, "screwdriver"));
  step("drawer", () => clickHotspot(s, "drawer"));
  step("hold-fuse", () => clickItem(s, "fuse"));
  step("fusebox", () => clickHotspot(s, "fusebox"));
  step("painting", () => clickHotspot(s, "painting"));
  s.overlay = null;
  step("keypad", () => clickHotspot(s, "keypad"));
  for (const d of KEYPAD_CODE) step(`key-${d}`, () => pressKeypad(s, d));
  step("safe", () => clickHotspot(s, "safe"));
  for (const n of DIAL_SEQUENCE) {
    while (s.dialValue !== n) turnDial(s, 1);
    step(`dial-${n}`, () => pressDialHeart(s));
  }
  step("hold-brass", () => clickItem(s, "brassKey"));
  step("chain", () => clickHotspot(s, "chain"));
  step("hold-iron", () => clickItem(s, "ironKey"));
  step("padlock", () => clickHotspot(s, "padlock"));
  step("door", () => clickHotspot(s, "door"));
  return { state: s, log };
}
