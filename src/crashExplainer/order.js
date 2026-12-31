// Crash Explainer order form: when the chosen country is not served yet, say so at once and offer the optional
// "notify me" box; the package choice and its cases (add/remove up to the package size, Jarne 15 Dec). The server
// checks the country, the package and every case again and never trusts this script.
(function () {
  var form = document.querySelector("form.order:not([data-preview-form])");
  if (!form) return;
  var select = form.querySelector('select[name="country"]');
  var box = document.getElementById("not-served");
  var name = document.getElementById("not-served-name");
  var submit = form.querySelector('button[type="submit"]');
  var orderOnly = form.querySelectorAll("[data-order-only]");
  function update() {
    var opt = select.options[select.selectedIndex];
    var notServed = opt && opt.value && opt.getAttribute("data-served") === "0";
    box.hidden = !notServed;
    if (notServed) name.textContent = opt.value === "ZZ" ? "your country" : opt.textContent;
    for (var i = 0; i < orderOnly.length; i++) {
      orderOnly[i].hidden = !!notServed;
      var inputs = orderOnly[i].querySelectorAll("input, textarea");
      for (var j = 0; j < inputs.length; j++) {
        if (notServed) { if (inputs[j].required) { inputs[j].setAttribute("data-req", "1"); inputs[j].required = false; } }
        else if (inputs[j].getAttribute("data-req") === "1") inputs[j].required = true;
      }
    }
    var preview = form.querySelector("[data-preview]");
    var payNote = form.querySelector("[data-pay-note]");
    var wantPreview = !notServed && preview && preview.checked;
    submit.textContent = notServed ? "Send" : wantPreview ? "Request my free preview" : "Continue to payment";
    if (payNote) payNote.hidden = !!notServed || !!wantPreview;
  }
  select.addEventListener("change", update);
  var previewBox = form.querySelector("[data-preview]");
  if (previewBox) previewBox.addEventListener("change", update);
  update();
})();

// Demo films (Jarne, 16 Dec): the poster with its title band shows whole, with our play button, until the film is
// started; then the native controls come back. Without this script the video keeps its controls from the HTML.
(function () {
  var demos = document.querySelectorAll(".demo");
  for (var i = 0; i < demos.length; i++) {
    (function (fig) {
      var v = fig.querySelector("video"), btn = fig.querySelector(".demo-play");
      if (!v) return;
      if (btn) {
        v.controls = false;
        fig.classList.add("enhanced");
        btn.removeAttribute("tabindex"); btn.removeAttribute("aria-hidden");
        btn.addEventListener("click", function () { v.controls = true; var p = v.play(); if (p && p.catch) p.catch(function () {}); });
      }
      v.addEventListener("play", function () { v.controls = true; fig.classList.add("playing"); });
      v.addEventListener("pause", function () { if (v.currentTime < 0.2 || v.ended) fig.classList.remove("playing"); });
      v.addEventListener("ended", function () { fig.classList.remove("playing"); });
    })(demos[i]);
  }
})();

// Packages: a pricing card's "Order now" (without a payment link) picks its package here without reloading the page;
// a pack shows "Add another case" up to its size. Cases above a smaller package are kept but switched off (not sent).
(function () {
  var form = document.querySelector("form.order:not([data-preview-form])");
  var list = form && form.querySelector("[data-case-list]");
  if (!list) return;
  var first = list.querySelector("[data-case]");
  var more = form.querySelector("[data-cases-more]");
  var addBtn = form.querySelector("[data-add-case]");
  var leftNote = form.querySelector("[data-cases-left]");
  var later = form.querySelector("[data-later]");
  var radios = form.querySelectorAll('input[name="package"]');

  function max() {
    for (var i = 0; i < radios.length; i++) if (radios[i].checked) return Number(radios[i].getAttribute("data-cases")) || 1;
    return 1;
  }
  function cases() { return list.querySelectorAll("[data-case]"); }
  function renumber() {
    var all = cases(), m = max(), shown = 0;
    for (var i = 0; i < all.length; i++) {
      var on = i < m;
      all[i].hidden = !on;
      var fields = all[i].querySelectorAll("input, textarea");
      for (var j = 0; j < fields.length; j++) fields[j].disabled = !on;
      all[i].querySelector(".case-title").textContent = "Case " + (i + 1);
      if (on) shown++;
    }
    var free = m - shown;
    more.hidden = m < 2;
    addBtn.hidden = free < 1;
    later.hidden = m < 2;
    leftNote.textContent = m < 2 ? "" : free > 0
      ? "You can add " + free + " more case" + (free === 1 ? "" : "s") + " now, or send " + (free === 1 ? "it" : "them") + " later."
      : "All " + m + " cases of this pack are in the form.";
  }
  function add() {
    if (cases().length >= max()) return;
    var c = first.cloneNode(true);
    var fields = c.querySelectorAll("input, textarea");
    for (var i = 0; i < fields.length; i++) { fields[i].value = ""; fields[i].disabled = false; }
    var rm = document.createElement("button");
    rm.type = "button"; rm.className = "case-remove"; rm.textContent = "Remove this case";
    rm.addEventListener("click", function () { c.remove(); renumber(); addBtn.focus(); });
    c.querySelector(".case-head").appendChild(rm);
    list.appendChild(c);
    renumber();
    c.querySelector("textarea").focus();
  }
  addBtn.addEventListener("click", add);
  for (var i = 0; i < radios.length; i++) radios[i].addEventListener("change", renumber);
  var picks = document.querySelectorAll("a[data-pick][data-form]");
  for (var k = 0; k < picks.length; k++) {
    picks[k].addEventListener("click", function (e) {
      var id = this.getAttribute("data-pick");
      for (var r = 0; r < radios.length; r++) if (radios[r].value === id) { radios[r].checked = true; }
      renumber();
      e.preventDefault();
      var target = document.getElementById("order");
      if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
      if (history.replaceState) history.replaceState(null, "", "?package=" + id + "#order");
    });
  }
  renumber();
})();
