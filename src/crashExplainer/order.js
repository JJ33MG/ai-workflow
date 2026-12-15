// Crash Explainer order form: when the chosen country is not served yet, say so at once and offer the optional
// "notify me" box. The server checks the country again and never trusts this script.
(function () {
  var form = document.querySelector("form.order");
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
    submit.textContent = notServed ? "Send" : "Send order request";
  }
  select.addEventListener("change", update);
  update();
})();
