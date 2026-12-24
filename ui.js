(function () {
  var api = window.WYR;
  var cards = window.WYR_CARDS || [];
  var app = document.getElementById("app");
  var state = api.createState(cards, "all", Math.random);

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
      localStorage.setItem("wyr.v1", JSON.stringify(api.exportState(state)));
    } catch (err) {}
  }

  var saved = readSave();
  if (saved) {
    var hydrated = api.hydrateState(saved, cards, Math.random);
    if (hydrated.ok) state = hydrated.state;
  }

  function keepAwake() {
    if (!navigator.wakeLock) return;
    navigator.wakeLock.request("screen").then(function () {}).catch(function () {});
  }

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") keepAwake();
  });

  document.addEventListener("contextmenu", function (event) { event.preventDefault(); });

  function render() {
    var card = api.current(state);
    persist();
    if (!card) {
      app.innerHTML = '<main class="shell"><article class="card"><h1 class="line">No cards</h1></article></main>';
      return;
    }
    app.innerHTML = [
      '<main class="shell">',
      '<article class="card">',
      '<p class="kicker">Would you rather</p>',
      '<h1 class="choice"><span class="letter letter-a">A</span><span class="line">' + api.escapeHtml(card.a) + "</span></h1>",
      '<p class="or">or</p>',
      '<h1 class="choice"><span class="letter letter-b">B</span><span class="line">' + api.escapeHtml(card.b) + "</span></h1>",
      '<p class="prompt">' + api.escapeHtml(card.talk) + "</p>",
      "</article>",
      '<button type="button" class="next" data-act="next">Next</button>',
      "</main>"
    ].join("");
  }

  app.addEventListener("click", function (event) {
    var button = event.target.closest("[data-act='next']");
    if (!button) return;
    keepAwake();
    try { if (navigator.vibrate) navigator.vibrate(12); } catch (err) {}
    api.nextCard(state);
    render();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Enter") return;
    if (event.target && event.target.tagName === "BUTTON") return;
    var button = app.querySelector("[data-act='next']");
    if (button) button.click();
  });

  keepAwake();
  render();
})();
