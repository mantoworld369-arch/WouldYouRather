(function () {
  var api = window.WYR;
  var cards = window.WYR_CARDS || [];
  var packs = window.WYR_PACKS || [];
  var app = document.getElementById("app");
  var view = "home";
  var draftPack = "all";
  var mode = "room";
  var draftMode = "room";
  var cardsFinished = 0;
  var started = false;
  var confirmNew = false;
  var countA = 0;
  var countB = 0;
  var talk = null;
  var state = api.createState(cards, "all", Math.random);

  function packLabel(id) {
    for (var i = 0; i < packs.length; i++) {
      if (packs[i].id === id) return packs[i].label;
    }
    return "All";
  }

  function readSave() {
    try {
      var raw = localStorage.getItem("wyr.v1") || "";
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (err) {
      return null;
    }
  }

  function persist() {
    try {
      var payload = api.exportState(state, cardsFinished, mode);
      payload.view = view === "card" || view === "pause" ? view : "home";
      payload.draftPack = draftPack;
      payload.draftMode = draftMode;
      payload.started = started;
      localStorage.setItem("wyr.v1", JSON.stringify(payload));
    } catch (err) {}
  }

  var saved = readSave();
  if (saved) {
    var hydrated = api.hydrateState(saved, cards, Math.random);
    state = hydrated.state;
    cardsFinished = hydrated.cardsFinished;
    if (hydrated.ok) {
      started = !!saved.started;
      draftPack = saved.draftPack || state.pack || "all";
      mode = hydrated.mode === "table" ? "table" : "room";
      draftMode = saved.draftMode === "table" || saved.draftMode === "room" ? saved.draftMode : mode;
      if (saved.view === "card" || saved.view === "pause") view = saved.view;
    }
  }

  function keepAwake() {
    if (!navigator.wakeLock) return;
    navigator.wakeLock.request("screen").then(function () {}).catch(function () {});
  }

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") keepAwake();
  });

  document.addEventListener("contextmenu", function (event) { event.preventDefault(); });

  function chipRow() {
    return packs.map(function (pack) {
      var pressed = pack.id === draftPack ? "true" : "false";
      return '<button type="button" class="chip" data-act="pack" data-pack="' + api.escapeHtml(pack.id) + '" aria-pressed="' + pressed + '">' + api.escapeHtml(pack.label) + "</button>";
    }).join("");
  }

  function modeLabel(id) {
    return id === "table" ? "Small table" : "Big room";
  }

  function modeRow() {
    var modes = [
      { id: "room", label: "Big room" },
      { id: "table", label: "Small table" }
    ];
    return modes.map(function (item) {
      var pressed = item.id === draftMode ? "true" : "false";
      return '<button type="button" class="chip" data-act="mode" data-mode="' + item.id + '" aria-pressed="' + pressed + '">' + item.label + "</button>";
    }).join("");
  }

  function steps() {
    var lines = draftMode === "table" ? api.HOW_TO_PLAY : api.ROOM_HOW;
    return lines.map(function (line, index) {
      return "<li><span class=\"badge\">" + (index + 1) + "</span><span>" + api.escapeHtml(line) + "</span></li>";
    }).join("");
  }

  function renderHome() {
    var night = started;
    var primary = night
      ? '<button type="button" class="primary" data-act="continue" data-primary>Continue</button>'
      : '<button type="button" class="primary" data-act="fresh" data-primary>Start the night</button>';
    var secondary = night
      ? '<button type="button" class="secondary" data-act="fresh">' + (confirmNew ? "Tap again to start over" : "Start a new night") + "</button>"
      : "";
    var welcome = draftMode === "table"
      ? "Best with 3–12 people. Two people can play too. There is no score."
      : "One screen for the whole room. Everyone talks at the same time. There is no score.";
    var progress = night && cardsFinished > 0
      ? '<p class="quiet">' + cardsFinished + " cards talked about · " + api.escapeHtml(packLabel(state.pack)) + " · " + api.escapeHtml(modeLabel(mode)) + "</p>"
      : '<p class="quiet">' + welcome + "</p>";
    return [
      '<main class="shell" data-view="home" data-mode="' + draftMode + '">',
      '<header class="top"><p class="eyebrow">Tipsy English Corner</p><p class="meta">1.1</p></header>',
      '<div class="grow">',
      '<h1 class="title">Would you rather</h1>',
      '<p class="lede">Two choices. Then we talk.</p>',
      '<div class="chips" role="group" aria-label="How you play">' + modeRow() + "</div>",
      '<section class="panel"><ol class="steps">' + steps() + "</ol></section>",
      progress,
      '<div class="chips" role="group" aria-label="Card pack">' + chipRow() + "</div>",
      '<p class="quiet">New night only. People is the best pack for meeting someone.</p>',
      "</div>",
      '<div class="actions">' + primary + secondary + "</div>",
      "</main>"
    ].join("");
  }

  function renderCard() {
    var card = api.current(state);
    if (!card) {
      return '<main class="shell" data-view="card"><h1 class="title">No cards</h1><div class="actions"><button type="button" class="primary" data-act="home" data-primary>Back</button></div></main>';
    }
    return [
      '<main class="shell" data-view="card" data-mode="' + mode + '">',
      '<header class="top"><p class="eyebrow">' + api.escapeHtml(packLabel(card.pack)) + '</p><p class="meta">' + (state.index + 1) + " / " + state.deck.length + "</p></header>",
      '<div class="grow tight">',
      '<h1 class="choice choice-a"><span class="letter">A</span><span class="line">' + api.escapeHtml(card.a) + "</span></h1>",
      '<p class="or">or</p>',
      '<p class="choice choice-b"><span class="letter">B</span><span class="line">' + api.escapeHtml(card.b) + "</span></p>",
      '<p class="hint">' + api.escapeHtml(mode === "table" ? api.CHOOSE_HINT : api.ROOM_HINT) + "</p>",
      "</div>",
      '<div class="actions">',
      mode === "table"
        ? '<button type="button" class="primary" data-act="count" data-primary>Count the hands</button><button type="button" class="secondary" data-act="skip">Skip the count</button>'
        : '<button type="button" class="primary" data-act="partner" data-primary>Talk to someone near you</button>',
      '<button type="button" class="texty" data-act="home">Packs</button>',
      "</div>",
      "</main>"
    ].join("");
  }

  function renderCount() {
    var ready = countA + countB > 0;
    return [
      '<main class="shell" data-view="count">',
      '<header class="top"><p class="eyebrow">Count</p><p class="meta">' + (countA + countB) + " people</p></header>",
      '<div class="grow">',
      '<h1 class="talk-title">How many hands?</h1>',
      '<p class="hint">Left hands are A. Right hands are B.</p>',
      '<div class="tally tally-a"><p class="name">A</p>',
      '<button type="button" class="step" data-act="minus" data-side="a" aria-label="Fewer people for A">−</button>',
      '<p class="num">' + countA + "</p>",
      '<button type="button" class="step" data-act="plus" data-side="a" aria-label="More people for A">+</button></div>',
      '<div class="tally tally-b"><p class="name">B</p>',
      '<button type="button" class="step" data-act="minus" data-side="b" aria-label="Fewer people for B">−</button>',
      '<p class="num">' + countB + "</p>",
      '<button type="button" class="step" data-act="plus" data-side="b" aria-label="More people for B">+</button></div>',
      "</div>",
      '<div class="actions">',
      '<button type="button" class="primary" data-act="result" data-primary' + (ready ? "" : " disabled") + ">Show who talks</button>",
      '<button type="button" class="secondary" data-act="back">Back to the card</button>',
      "</div>",
      "</main>"
    ].join("");
  }

  function renderTalk() {
    var card = api.current(state);
    var lines = talk.script.lines.map(function (line) {
      return "<li>" + api.escapeHtml(line) + "</li>";
    }).join("");
    var prompts = "";
    if (talk.script.talk) {
      prompts += '<section class="prompt"><p class="kicker">Talk about this</p><p>' + api.escapeHtml(talk.script.talk) + "</p></section>";
    }
    if (talk.script.ask) {
      var askKicker = talk.script.ask.charAt(talk.script.ask.length - 1) === "?" ? "Ask this" : "Then say";
      prompts += '<section class="prompt"><p class="kicker">' + askKicker + "</p><p>" + api.escapeHtml(talk.script.ask) + "</p></section>";
    }
    var score = talk.counts
      ? '<p class="scoreline">A ' + talk.counts.a + " · B " + talk.counts.b + "</p>"
      : "";
    return [
      '<main class="shell" data-view="talk">',
      '<header class="top"><p class="eyebrow">Talk</p><p class="meta">One sentence is enough</p></header>',
      '<div class="grow">',
      "<h1 class=\"talk-title\">" + api.escapeHtml(talk.script.title) + "</h1>",
      score,
      '<ul class="lines">' + lines + "</ul>",
      '<p class="memory"><span class="dot dot-a"></span><b>A</b> ' + api.escapeHtml(card.a) + "</p>",
      '<p class="memory"><span class="dot dot-b"></span><b>B</b> ' + api.escapeHtml(card.b) + "</p>",
      prompts,
      "</div>",
      '<div class="actions"><button type="button" class="primary" data-act="next" data-primary>Next</button></div>',
      "</main>"
    ].join("");
  }

  function renderPause() {
    var pause = mode === "table" ? api.PAUSE : api.ROOM_PAUSE;
    var lines = pause.lines.map(function (line) {
      return "<li>" + api.escapeHtml(line) + "</li>";
    }).join("");
    return [
      '<main class="shell" data-view="pause" data-mode="' + mode + '">',
      '<header class="top"><p class="eyebrow">After 8 cards</p><p class="meta">' + cardsFinished + " done</p></header>",
      '<div class="grow">',
      '<h1 class="talk-title">' + api.escapeHtml(pause.title) + "</h1>",
      '<ul class="lines">' + lines + "</ul>",
      "</div>",
      '<div class="actions"><button type="button" class="primary" data-act="resume" data-primary>Continue</button></div>',
      "</main>"
    ].join("");
  }

  function render() {
    var html = renderHome();
    if (view === "card") html = renderCard();
    if (view === "count") html = renderCount();
    if (view === "talk") html = renderTalk();
    if (view === "pause") html = renderPause();
    app.innerHTML = html;
    persist();
  }

  function startNight() {
    mode = draftMode === "table" ? "table" : "room";
    state = api.createState(cards, draftPack, Math.random);
    cardsFinished = 0;
    started = true;
    confirmNew = false;
    talk = null;
    view = "card";
    render();
  }

  app.addEventListener("click", function (event) {
    var button = event.target.closest("button");
    if (!button) return;
    var act = button.getAttribute("data-act");
    if (!act) return;
    keepAwake();
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (err) {}

    if (act === "mode") {
      draftMode = button.getAttribute("data-mode") === "table" ? "table" : "room";
      confirmNew = false;
      render();
      return;
    }
    if (act === "pack") {
      draftPack = button.getAttribute("data-pack") || "all";
      confirmNew = false;
      render();
      return;
    }
    if (act === "fresh") {
      if (started && !confirmNew) {
        confirmNew = true;
        render();
        return;
      }
      startNight();
      return;
    }
    if (act === "continue") {
      confirmNew = false;
      view = "card";
      render();
      return;
    }
    if (act === "home") {
      confirmNew = false;
      view = "home";
      render();
      return;
    }
    if (act === "partner") {
      if (mode !== "room") return;
      talk = {
        script: api.partnerScript(api.current(state)),
        counts: null
      };
      view = "talk";
      render();
      return;
    }
    if (act === "count") {
      if (mode !== "table") return;
      countA = 0;
      countB = 0;
      view = "count";
      render();
      return;
    }
    if (act === "back") {
      view = "card";
      render();
      return;
    }
    if (act === "plus" || act === "minus") {
      var side = button.getAttribute("data-side");
      var delta = act === "plus" ? 1 : -1;
      if (side === "a") countA = api.clampCount(countA + delta);
      if (side === "b") countB = api.clampCount(countB + delta);
      render();
      return;
    }
    if (act === "result") {
      if (countA + countB === 0) return;
      talk = {
        script: api.roomScript(api.decideRoom(countA, countB), api.current(state)),
        counts: { a: countA, b: countB }
      };
      view = "talk";
      render();
      return;
    }
    if (act === "skip") {
      if (mode !== "table") return;
      talk = {
        script: api.roomScript({ kind: "skip", side: null }, api.current(state)),
        counts: null
      };
      view = "talk";
      render();
      return;
    }
    if (act === "next") {
      cardsFinished += 1;
      if (api.shouldPause(cardsFinished)) view = "pause";
      else {
        api.nextCard(state);
        view = "card";
      }
      render();
      return;
    }
    if (act === "resume") {
      api.nextCard(state);
      view = "card";
      render();
    }
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Enter") return;
    if (event.target && event.target.tagName === "BUTTON") return;
    var primary = app.querySelector("[data-primary]");
    if (!primary || primary.disabled) return;
    primary.click();
  });

  keepAwake();
  render();
})();
