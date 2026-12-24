var assert = require("assert");
var path = require("path");
var game = require(path.join("..", "game.js"));
var data = require(path.join("..", "cards.js"));

function zeroRng() { return 0; }

(function cardsArePlayable() {
  var cards = data.cards;
  var packIds = {};
  data.packs.forEach(function (pack) { packIds[pack.id] = true; });
  assert.strictEqual(cards.length, 360, "need 360 cards, got " + cards.length);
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

(function howToPlayTeachesTheRoom() {
  assert.strictEqual(game.HOW_TO_PLAY.length, 4);
  var text = game.HOW_TO_PLAY.join(" ");
  assert.ok(text.indexOf("Left hand") !== -1);
  assert.ok(text.indexOf("smaller side") !== -1);
  assert.ok(text.indexOf("One sentence") !== -1);
  assert.ok(game.CHOOSE_HINT.indexOf("Left hand") !== -1);
  assert.ok(game.PAUSE.lines.length >= 3);
  assert.strictEqual(game.ROOM_HOW.length, 4);
  var roomText = game.ROOM_HOW.join(" ");
  assert.ok(roomText.indexOf("someone near you") !== -1);
  assert.ok(roomText.indexOf("at the same time") !== -1);
  assert.ok(roomText.indexOf("One sentence") !== -1);
  assert.ok(game.ROOM_HINT.indexOf("Left hand") !== -1);
  assert.ok(game.ROOM_PAUSE.title.indexOf("new person") !== -1);
  assert.ok(game.ROOM_PAUSE.lines.join(" ").indexOf("not talked to yet") !== -1);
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
  assert.ok(!game.cardKey(afterWrap) || game.cardKey(afterWrap) !== game.cardKey(last));
  assert.notStrictEqual(game.cardKey(afterWrap), game.cardKey(last));
})();

(function roomRules() {
  assert.strictEqual(game.decideRoom(0, 0).kind, "empty");
  assert.strictEqual(game.decideRoom(4, 0).kind, "unanimous");
  assert.strictEqual(game.decideRoom(4, 0).side, "a");
  assert.strictEqual(game.decideRoom(0, 2).side, "b");
  assert.strictEqual(game.decideRoom(3, 3).kind, "tie");
  assert.strictEqual(game.decideRoom(1, 5).kind, "brave");
  assert.strictEqual(game.decideRoom(1, 5).side, "a");
  assert.strictEqual(game.decideRoom(2, 5).kind, "smaller");
  assert.strictEqual(game.decideRoom(5, 2).side, "b");
  assert.strictEqual(game.clampCount(-3), 0);
  assert.strictEqual(game.clampCount(40), 30);

  var card = data.cards[0];
  var smaller = game.roomScript(game.decideRoom(2, 5), card);
  assert.ok(smaller.title.indexOf("A is smaller") === 0);
  assert.strictEqual(smaller.talk, card.talk);
  assert.strictEqual(smaller.ask, card.ask);
  var brave = game.roomScript(game.decideRoom(6, 1), card);
  assert.ok(brave.title.indexOf("brave person chose B") !== -1);
  assert.ok(brave.lines.join(" ").indexOf("Side A") !== -1);
  var tie = game.roomScript(game.decideRoom(4, 4), card);
  assert.ok(tie.title.indexOf("Same number") !== -1);
  var all = game.roomScript(game.decideRoom(0, 7), card);
  assert.ok(all.ask.indexOf("switch to A") !== -1);
  var skipped = game.roomScript({ kind: "skip", side: null }, card);
  assert.strictEqual(skipped.talk, card.talk);
  var partner = game.partnerScript(card);
  assert.ok(partner.title.indexOf("near you") !== -1);
  assert.strictEqual(partner.talk, card.talk);
  assert.strictEqual(partner.ask, card.ask);
  assert.ok(partner.lines.join(" ").indexOf("Same choice") !== -1);
})();

(function pauseEveryEightCards() {
  assert.strictEqual(game.shouldPause(0), false);
  assert.strictEqual(game.shouldPause(7), false);
  assert.strictEqual(game.shouldPause(8), true);
  assert.strictEqual(game.shouldPause(16), true);
})();

(function hydrateKeepsTheSameCard() {
  var state = game.createState(data.cards, "travel", zeroRng);
  game.nextCard(state);
  var saved = game.exportState(state, 3, "room");
  var restored = game.hydrateState(saved, data.cards, zeroRng);
  assert.strictEqual(restored.ok, true);
  assert.strictEqual(restored.mode, "room");
  assert.strictEqual(game.current(restored.state).a, game.current(state).a);
  assert.strictEqual(restored.cardsFinished, 3);
  var legacy = game.exportState(state, 3);
  delete legacy.mode;
  var oldNight = game.hydrateState(legacy, data.cards, zeroRng);
  assert.strictEqual(oldNight.ok, true);
  assert.strictEqual(oldNight.mode, "table");
  var fresh = game.hydrateState({ version: 1, pack: "all", deck: [], index: 0 }, data.cards, zeroRng);
  assert.strictEqual(fresh.ok, false);
  assert.strictEqual(fresh.mode, "room");
  assert.strictEqual(fresh.state.index, 0);
})();

assert.strictEqual(game.escapeHtml("<a&\"' >"), "&lt;a&amp;&quot;&#39; &gt;");
console.log("ok " + data.cards.length + " cards");
