(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.WYR = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  var HOW_TO_PLAY = [
    "Put one phone in the middle. Read both choices out loud.",
    "Left hand up for A. Right hand up for B. Do not talk yet.",
    "Count the hands. The smaller side speaks first.",
    "One sentence is enough. Then ask the question on the card."
  ];

  var CHOOSE_HINT = "Left hand up for A. Right hand up for B. No talking yet.";

  var PAUSE = {
    title: "Pause.",
    lines: [
      "Look at someone you do not know well.",
      "Ask them one thing you remember from tonight.",
      "One sentence. Then we continue."
    ]
  };

  var ROOM_HOW = [
    "One big screen. Read both choices out loud.",
    "Left hand up for A. Right hand up for B.",
    "Turn to someone near you. Talk at the same time.",
    "Same choice: say why. Different choice: ask the question. One sentence."
  ];

  var ROOM_HINT = "Left hand up for A. Right hand up for B. Then talk to someone near you.";

  var ROOM_PAUSE = {
    title: "Find a new person.",
    lines: [
      "Look for someone you have not talked to yet.",
      "Stand next to them for the next cards.",
      "One sentence. Then we continue."
    ]
  };

  function copyCard(card) {
    return { pack: card.pack, a: card.a, b: card.b, talk: card.talk, ask: card.ask };
  }

  function cardKey(card) {
    return card.a + "\n" + card.b;
  }

  function shuffle(list, rng) {
    var arr = list.slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(rng() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function cardsForPack(cards, pack) {
    if (!pack || pack === "all") return (cards || []).slice();
    return (cards || []).filter(function (card) { return card.pack === pack; });
  }

  function buildDeck(cards, rng) {
    return shuffle((cards || []).map(copyCard), rng || Math.random);
  }

  function sameCard(left, right) {
    return !!left && !!right && left.a === right.a && left.b === right.b;
  }

  function createState(cards, pack, rng) {
    var random = rng || Math.random;
    var list = cardsForPack(cards, pack);
    return {
      cards: cards || [],
      pack: pack || "all",
      rng: random,
      deck: buildDeck(list, random),
      index: 0
    };
  }

  function current(state) {
    return state.deck[state.index] || null;
  }

  function nextCard(state) {
    var previous = current(state);
    state.index += 1;
    if (state.index >= state.deck.length) {
      state.deck = buildDeck(cardsForPack(state.cards, state.pack), state.rng);
      state.index = 0;
      if (sameCard(previous, state.deck[0]) && state.deck.length > 1) {
        state.deck.push(state.deck.shift());
      }
    }
    return current(state);
  }

  function clampCount(value) {
    var n = value | 0;
    if (n < 0) return 0;
    if (n > 30) return 30;
    return n;
  }

  function decideRoom(countA, countB) {
    var a = clampCount(countA);
    var b = clampCount(countB);
    if (a + b === 0) return { kind: "empty", side: null };
    if (a === 0) return { kind: "unanimous", side: "b" };
    if (b === 0) return { kind: "unanimous", side: "a" };
    if (a === b) return { kind: "tie", side: null };
    if (a === 1 && b > 1) return { kind: "brave", side: "a" };
    if (b === 1 && a > 1) return { kind: "brave", side: "b" };
    if (a < b) return { kind: "smaller", side: "a" };
    return { kind: "smaller", side: "b" };
  }

  function roomScript(decision, card) {
    var sideName = decision.side === "a" ? "A" : "B";
    var other = decision.side === "a" ? "B" : "A";
    if (!decision || decision.kind === "empty") {
      return {
        title: "Count the room first.",
        lines: ["Add at least one person."],
        talk: "",
        ask: ""
      };
    }
    if (decision.kind === "skip") {
      return {
        title: "Both sides can speak.",
        lines: [
          "If one side is smaller, they start.",
          "One sentence is enough."
        ],
        talk: card.talk,
        ask: card.ask
      };
    }
    if (decision.kind === "unanimous") {
      return {
        title: "The whole room chose " + sideName + ".",
        lines: [
          "Pick one person to say why.",
          "One sentence is enough."
        ],
        talk: card.talk,
        ask: "Would anyone quietly switch to " + other + "?"
      };
    }
    if (decision.kind === "tie") {
      return {
        title: "Same number on both sides.",
        lines: [
          "Each side chooses one speaker.",
          "One sentence is enough."
        ],
        talk: card.talk,
        ask: card.ask
      };
    }
    if (decision.kind === "brave") {
      return {
        title: "One brave person chose " + sideName + ".",
        lines: [
          "Side " + other + " may ask one short question.",
          "Then the brave person answers."
        ],
        talk: card.talk,
        ask: card.ask
      };
    }
    return {
      title: sideName + " is smaller. Side " + sideName + " speaks first.",
      lines: [
        "One sentence each.",
        "Then side " + other + " can ask the question."
      ],
      talk: card.talk,
      ask: card.ask
    };
  }

  function partnerScript(card) {
    return {
      title: "Talk to someone near you.",
      lines: [
        "Same choice: say why you picked it.",
        "Different choice: ask them the question.",
        "One sentence is enough."
      ],
      talk: card.talk,
      ask: card.ask
    };
  }

  function shouldPause(cardsFinished) {
    return cardsFinished > 0 && cardsFinished % 8 === 0;
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch];
    });
  }

  function exportState(state, cardsFinished, mode) {
    var payload = {
      version: 1,
      pack: state.pack,
      deck: state.deck.map(copyCard),
      index: state.index,
      cardsFinished: cardsFinished | 0
    };
    if (mode === "room" || mode === "table") payload.mode = mode;
    return payload;
  }

  function deckLooksValid(deck, cards, pack) {
    var list = cardsForPack(cards, pack);
    if (!Array.isArray(deck) || deck.length !== list.length || list.length === 0) return false;
    var known = {};
    list.forEach(function (card) { known[cardKey(card)] = card; });
    var seen = {};
    for (var i = 0; i < deck.length; i++) {
      var item = deck[i];
      if (!item) return false;
      var key = cardKey(item);
      if (!known[key] || seen[key]) return false;
      seen[key] = true;
    }
    return true;
  }

  function hydrateState(data, cards, rng) {
    var pack = data && data.pack ? data.pack : "all";
    var state = createState(cards, pack, rng);
    if (!data || data.version !== 1) return { state: state, cardsFinished: 0, ok: false, mode: "room" };
    if (!deckLooksValid(data.deck, cards, pack)) return { state: state, cardsFinished: 0, ok: false, mode: "room" };
    if (typeof data.index !== "number" || data.index < 0 || data.index >= data.deck.length) {
      return { state: state, cardsFinished: 0, ok: false, mode: "room" };
    }
    var known = {};
    cardsForPack(cards, pack).forEach(function (card) { known[cardKey(card)] = card; });
    state.deck = data.deck.map(function (item) { return copyCard(known[cardKey(item)]); });
    state.index = data.index;
    var finished = data.cardsFinished | 0;
    if (finished < 0) finished = 0;
    var mode = data.mode === "room" || data.mode === "table" ? data.mode : "table";
    return { state: state, cardsFinished: finished, ok: true, mode: mode };
  }

  return {
    HOW_TO_PLAY: HOW_TO_PLAY,
    CHOOSE_HINT: CHOOSE_HINT,
    PAUSE: PAUSE,
    ROOM_HOW: ROOM_HOW,
    ROOM_HINT: ROOM_HINT,
    ROOM_PAUSE: ROOM_PAUSE,
    copyCard: copyCard,
    cardKey: cardKey,
    shuffle: shuffle,
    cardsForPack: cardsForPack,
    buildDeck: buildDeck,
    createState: createState,
    current: current,
    nextCard: nextCard,
    clampCount: clampCount,
    decideRoom: decideRoom,
    roomScript: roomScript,
    partnerScript: partnerScript,
    shouldPause: shouldPause,
    escapeHtml: escapeHtml,
    exportState: exportState,
    hydrateState: hydrateState
  };
});
