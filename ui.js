(function () {
  var api = window.WYR;
  var cards = window.WYR_CARDS || [];
  var app = document.getElementById("app");
  var state = api.createState(cards, "all", Math.random);

  function keepAwake() {
    if (!navigator.wakeLock) return;
    navigator.wakeLock.request("screen").then(function () {}).catch(function () {});
  }

  document.addEventListener("visibilitychange", function () {
    if (document.visibilityState === "visible") keepAwake();
  });

  document.addEventListener("contextmenu", function (event) { event.preventDefault(); });

  function zhOf(text) {
    var map = window.WYR_ZH || {};
    var line = map[text];
    if (!line) return "";
    return '<span class="zh">' + api.escapeHtml(line) + "</span>";
  }

  function render() {
    var card = api.current(state);
    if (!card) {
      app.innerHTML = '<main class="shell"><p class="brand">Would You Rather</p><p class="line">No cards</p></main>';
      return;
    }
    app.innerHTML = [
      '<main class="shell">',
      '<header class="top">',
      '<p class="brand">Would You Rather</p>',
      '<p class="task">Pick one</p>',
      "</header>",
      '<div class="grow">',
      '<h1 class="choice choice-a"><span class="letter">A</span><span class="line">' + api.escapeHtml(card.a) + "</span>" + zhOf(card.a) + "</h1>",
      '<p class="or">or</p>',
      '<h2 class="choice choice-b"><span class="letter">B</span><span class="line">' + api.escapeHtml(card.b) + "</span>" + zhOf(card.b) + "</h2>",
      '<p class="prompt"><span class="ask">Then ask</span><span class="talk">' + api.escapeHtml(card.talk) + "</span>" + zhOf(card.talk) + "</p>",
      "</div>",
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

  try { localStorage.removeItem("wyr.v1"); } catch (err) {}
  keepAwake();
  render();
})();
