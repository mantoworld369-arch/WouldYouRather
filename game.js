(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.WYR = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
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

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch];
    });
  }

  function exportState(state) {
    return {
      version: 1,
      pack: state.pack,
      deck: state.deck.map(copyCard),
      index: state.index
    };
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
    if (!data || data.version !== 1) return { state: state, ok: false };
    if (!deckLooksValid(data.deck, cards, pack)) return { state: state, ok: false };
    if (typeof data.index !== "number" || data.index < 0 || data.index >= data.deck.length) {
      return { state: state, ok: false };
    }
    var known = {};
    cardsForPack(cards, pack).forEach(function (card) { known[cardKey(card)] = card; });
    state.deck = data.deck.map(function (item) { return copyCard(known[cardKey(item)]); });
    state.index = data.index;
    return { state: state, ok: true };
  }

  return {
    copyCard: copyCard,
    cardKey: cardKey,
    shuffle: shuffle,
    cardsForPack: cardsForPack,
    buildDeck: buildDeck,
    createState: createState,
    current: current,
    nextCard: nextCard,
    escapeHtml: escapeHtml,
    exportState: exportState,
    hydrateState: hydrateState
  };
});
