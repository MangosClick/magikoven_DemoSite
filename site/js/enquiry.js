/* enquiry.js: three-step "write to us" form (madegood contact steps).
   Nothing is sent to a server: the message is validated here, then opened in
   WhatsApp (or email) for the visitor to send. Pure helpers are exported for
   tests; the DOM part only runs in the browser. */
(function (root, factory) {
  "use strict";
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else { root.MO = root.MO || {}; root.MO.enquiry = api; }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var TOPICS = ["A cake order", "A party or bulk order", "Feedback", "Something else"];
  var OUTLETS = ["Court Road", "Stadium Bypass Road", "Calicut Bypass Road", "Any outlet"];
  var NAME_MIN = 2;
  var NAME_MAX = 80;
  var MESSAGE_MAX = 800;

  // strips control characters, zero-width and bidi-override marks, so the
  // message the owner receives reads exactly as it looks
  function clean(value) {
    return typeof value === "string" ? value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202E\u2066-\u2069]/g, "").trim() : "";
  }

  /** Indian phone numbers: 10 digits, with optional +91 / 91 / 0 prefix.
      Returns "+91 98765 43210" or null. */
  function normalisePhone(raw) {
    var digits = clean(raw).replace(/[\s\-().]/g, "");
    if (!/^\+?\d+$/.test(digits)) return null;
    digits = digits.replace(/^\+/, "");
    if (digits.length === 12 && digits.indexOf("91") === 0) digits = digits.slice(2);
    else if (digits.length === 11 && digits.charAt(0) === "0") digits = digits.slice(1);
    if (digits.length !== 10) return null;
    return "+91 " + digits.slice(0, 5) + " " + digits.slice(5);
  }

  /** Validate one step (0, 1 or 2). Returns { field: message } for each problem. */
  function validateStep(step, data) {
    var errors = {};
    if (step === 0 && TOPICS.indexOf(data.topic) === -1) errors.topic = "Pick one so we know who should reply.";
    if (step === 1 && OUTLETS.indexOf(data.outlet) === -1) errors.outlet = "Pick an outlet, or choose “Any is fine”.";
    if (step === 2) {
      var name = clean(data.name).replace(/\s+/g, " ");
      if (name.length < NAME_MIN) errors.name = "Please tell us your name.";
      else if (name.length > NAME_MAX) errors.name = "That name is a little long. Up to " + NAME_MAX + " characters.";
      if (!normalisePhone(data.phone)) errors.phone = "Enter a 10-digit phone number, like 98765 43210.";
      var message = clean(data.message);
      if (message.length > MESSAGE_MAX) errors.message = "Please keep it under " + MESSAGE_MAX + " characters.";
      else if (data.topic === "Feedback" && !message) errors.message = "Tell us what you’d like to share.";
    }
    return errors;
  }

  function validateAll(data) {
    return Object.assign({}, validateStep(0, data), validateStep(1, data), validateStep(2, data));
  }

  /** Plain-text message for WhatsApp or email. Assumes validated data. */
  function buildMessage(data) {
    var lines = [
      "Hello Magik Oven, this is " + clean(data.name).replace(/\s+/g, " ") + ".",
      "About: " + data.topic,
      "Outlet: " + data.outlet,
      "Phone: " + normalisePhone(data.phone),
    ];
    var message = clean(data.message);
    if (message) lines.push("", message);
    return lines.join("\n");
  }

  function whatsappUrl(number, text) {
    if (!/^\d{10,15}$/.test(number)) throw new Error("WhatsApp number must be digits only, with country code");
    return "https://wa.me/" + number + "?text=" + encodeURIComponent(text);
  }

  function mailtoUrl(email, subject, text) {
    return "mailto:" + email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(text);
  }

  return {
    TOPICS: TOPICS, OUTLETS: OUTLETS, normalisePhone: normalisePhone, validateStep: validateStep,
    validateAll: validateAll, buildMessage: buildMessage, whatsappUrl: whatsappUrl, mailtoUrl: mailtoUrl,
  };
});

(function () {
  "use strict";
  if (typeof window === "undefined") return;
  var MO = window.MO;
  if (!MO || !MO.define) return;
  var u = MO.util;
  var WHATSAPP = "919020204646";
  var EMAIL = "magikoven@gmail.com";
  var AUTO_ADVANCE_MS = 240;

  MO.define("enquiry", function () {
    var form = u.qs("[data-enquiry]");
    if (!form) return;
    var api = MO.enquiry;
    var steps = u.qsa("[data-step]", form);
    var done = u.qs("[data-step-done]", form);
    var nav = u.qs("[data-steps-nav]", form);
    var back = u.qs("[data-steps-back]", form);
    var next = u.qs("[data-steps-next]", form);
    var send = u.qs("[data-steps-send]", form);
    var fill = u.qs("[data-steps-fill]", form);
    var count = u.qs("[data-steps-count]", form);
    var at = 0;

    function data() {
      var fd = new FormData(form);
      return { topic: fd.get("topic"), outlet: fd.get("outlet"), name: fd.get("name"), phone: fd.get("phone"), message: fd.get("message") };
    }
    function showErrors(errors) {
      u.qsa("[data-error]", form).forEach(function (el) {
        var key = el.getAttribute("data-error");
        var msg = errors[key];
        el.hidden = !msg;
        el.textContent = msg || "";
        var input = form.elements[key];
        if (input && input.setAttribute) {
          input.setAttribute("aria-invalid", msg ? "true" : "false");
          if (msg) { el.id = "err-" + key; input.setAttribute("aria-describedby", el.id); }
        }
      });
      var first = Object.keys(errors)[0];
      if (first && form.elements[first]) {
        var target = form.elements[first];
        (target.length ? target[0] : target).focus();
      }
    }
    function go(i, quiet) {
      at = i;
      steps.forEach(function (s, j) { s.hidden = j !== i; s.classList.toggle("is-on", j === i); });
      back.hidden = i === 0;
      next.hidden = i === steps.length - 1;
      send.hidden = i !== steps.length - 1;
      fill.parentNode.style.setProperty("--step", ((i + 1) / steps.length).toFixed(3));
      count.textContent = "Step " + (i + 1) + " of " + steps.length;
      var legend = u.qs("legend", steps[i]);
      if (legend && !quiet) { legend.tabIndex = -1; legend.focus({ preventScroll: true }); }
    }
    function tryNext() {
      var errors = api.validateStep(at, data());
      showErrors(errors);
      if (!Object.keys(errors).length) go(at + 1);
    }

    next.addEventListener("click", tryNext);
    back.addEventListener("click", function () { showErrors({}); go(at - 1); });
    form.addEventListener("keydown", function (e) {
      if (e.key === "Enter" && e.target.tagName === "INPUT" && at < steps.length - 1) { e.preventDefault(); tryNext(); }
    });
    // a pointer click on a choice moves on by itself, like the reference form;
    // keyboard users arrowing through a radio group are never moved on
    // one pending auto-advance at most: a double-click or a quick Next must not skip a step
    var advance = 0;
    form.addEventListener("click", function (e) {
      clearTimeout(advance);
      if (e.detail === 0 || !e.target.closest(".choice") || at >= steps.length - 1) return;
      var from = at;
      advance = setTimeout(function () { if (at === from) tryNext(); }, AUTO_ADVANCE_MS);
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = data();
      var errors = api.validateAll(d);
      if (Object.keys(errors).length) {
        var stepOf = errors.topic ? 0 : errors.outlet ? 1 : 2;
        if (stepOf !== at) go(stepOf);
        showErrors(errors);
        return;
      }
      var text = api.buildMessage(d);
      var wa = api.whatsappUrl(WHATSAPP, text);
      u.qs("[data-wa-fallback]", form).href = wa;
      u.qs("[data-mail-fallback]", form).href = api.mailtoUrl(EMAIL, "Enquiry: " + d.topic, text);
      window.open(wa, "_blank", "noopener");
      steps.forEach(function (s) { s.hidden = true; });
      nav.hidden = true;
      done.hidden = false;
      count.textContent = "Done";
      fill.parentNode.style.setProperty("--step", 1);
      done.focus();
    });
    u.qs("[data-steps-restart]", form).addEventListener("click", function () {
      form.reset();
      showErrors({});
      done.hidden = true;
      nav.hidden = false;
      go(0);
    });
    go(0, true);
  });
})();
