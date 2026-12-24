var assert = require("assert");
var path = require("path");
var game = require(path.join("..", "game.js"));
var data = require(path.join("..", "cards.js"));

function zeroRng() { return 0; }

(function cardsArePlayable() {
  var cards = data.cards;
  var packIds = {};
  data.packs.forEach(function (pack) { packIds[pack.id] = true; });
  assert.strictEqual(cards.length, 702, "need 702 cards, got " + cards.length);
  var banned = /\b(sex|sexual|nude|naked|orgasm|condom|hookup|hook-up|kiss(?:ed|ing)?|drunk|vodka|hangover|beer|wine|alcohol)\b/i;
  var seen = {};
  cards.forEach(function (card) {
    assert.ok(packIds[card.pack], "unknown pack " + card.pack);
    ["a", "b", "talk", "ask"].forEach(function (field) {
      assert.strictEqual(typeof card[field], "string", field);
      assert.ok(card[field].length >= 10 && card[field].length <= 110, field + " length " + card[field]);
    });
    assert.ok(/^[A-Z]/.test(card.a) && /^[A-Z]/.test(card.b), card.a);
    assert.ok(card.talk.charAt(card.talk.length - 1) === "?", card.talk);
    assert.ok(card.ask.charAt(card.ask.length - 1) === "?" || card.ask.charAt(card.ask.length - 1) === ".", card.ask);
    assert.notStrictEqual(card.a, card.b);
    assert.ok(!banned.test(card.a + " " + card.b + " " + card.talk + " " + card.ask), card.a);
    assert.ok(!seen[game.cardKey(card)], "duplicate " + card.a);
    seen[game.cardKey(card)] = true;
  });
  var counts = {};
  cards.forEach(function (card) { counts[card.pack] = (counts[card.pack] || 0) + 1; });
  ["everyday", "food", "travel", "work", "silly", "future"].forEach(function (id) {
    assert.ok(counts[id] >= 45, id + " has " + counts[id]);
  });
  assert.ok(counts.people >= 50, "people has " + counts.people);
  assert.ok(counts.silly >= 40, "silly has " + counts.silly);
})();

(function packFilterAndDeck() {
  var people = game.cardsForPack(data.cards, "people");
  people.forEach(function (card) { assert.strictEqual(card.pack, "people"); });
  assert.strictEqual(game.cardsForPack(data.cards, "all").length, data.cards.length);
  var deck = game.buildDeck(people, zeroRng);
  assert.strictEqual(deck.length, people.length);
  var seen = {};
  deck.forEach(function (card) {
    assert.ok(!seen[game.cardKey(card)]);
    seen[game.cardKey(card)] = true;
  });
})();

(function nextCardUsesTheWholePackBeforeRepeat() {
  var state = game.createState(data.cards, "food", zeroRng);
  var seen = {};
  var first = game.current(state);
  seen[game.cardKey(first)] = true;
  var foodCount = game.cardsForPack(data.cards, "food").length;
  for (var i = 0; i < foodCount - 1; i++) {
    var card = game.nextCard(state);
    assert.ok(!seen[game.cardKey(card)], "repeat before the deck ends");
    seen[game.cardKey(card)] = true;
  }
  var last = game.current(state);
  var afterWrap = game.nextCard(state);
  assert.notStrictEqual(game.cardKey(afterWrap), game.cardKey(last));
})();

(function hydrateKeepsTheSameCard() {
  var state = game.createState(data.cards, "travel", zeroRng);
  game.nextCard(state);
  var saved = game.exportState(state);
  var restored = game.hydrateState(saved, data.cards, zeroRng);
  assert.strictEqual(restored.ok, true);
  assert.strictEqual(game.current(restored.state).a, game.current(state).a);
  var fresh = game.hydrateState({ version: 1, pack: "all", deck: [], index: 0 }, data.cards, zeroRng);
  assert.strictEqual(fresh.ok, false);
  assert.strictEqual(fresh.state.index, 0);
})();

assert.strictEqual(game.escapeHtml("<a&\"' >"), "&lt;a&amp;&quot;&#39; &gt;");

(function chineseHintCoversEveryVisibleLine() {
  var zh = require(path.join("..", "zh.js"));
  var cjk = /[\u4e00-\u9fff]/;
  data.cards.forEach(function (card) {
    ["a", "b", "talk"].forEach(function (field) {
      var line = zh[card[field]];
      assert.strictEqual(typeof line, "string", "missing zh for " + card[field]);
      assert.ok(line.length > 0 && line.length <= 40, "zh length " + line.length + " for " + card[field]);
      assert.ok(cjk.test(line), "no Chinese in " + card[field]);
      assert.notStrictEqual(line, card[field]);
      if (card[field].charAt(card[field].length - 1) === "?") {
        assert.strictEqual(line.charAt(line.length - 1), "？", card[field]);
      } else {
        assert.ok(line.charAt(line.length - 1) !== "？" && line.charAt(line.length - 1) !== "?", card[field]);
      }
    });
  });
})();

console.log("ok " + data.cards.length + " cards");
