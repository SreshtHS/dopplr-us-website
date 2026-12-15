/* Dopplr site: first-party visit tracking (POST to for.dopplr.info/api/site -> D1, read by the outbound dashboard)
   plus optional GA4 events for every CTA click, demo booking and email click.
   Open any page once with ?me=1 to stop tracking your own browser (?me=0 to undo). */
(function () {
  // ── First-party tracking ─────────────────────────────────
  var API = "https://for.dopplr.info/api/site";
  var ME = (function () { try { var q = new URLSearchParams(location.search); if (q.has("me")) localStorage.setItem("dopplr_me", q.get("me") === "0" ? "" : "1"); return !!localStorage.getItem("dopplr_me"); } catch (e) { return false; } })();
  var SID = (function () { try { var s = sessionStorage.getItem("dopplr_sid"); if (!s) { s = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem("dopplr_sid", s); } return s; } catch (e) { return "x" + Math.random().toString(36).slice(2); } })();
  var T0 = Date.now(), LEFT = false;
  function send(t, extra) {
    if (ME || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
    var b = { sid: SID, t: t, host: location.hostname, path: location.pathname, ref: document.referrer, ms: Date.now() - T0 };
    for (var k in extra) b[k] = extra[k];
    var body = JSON.stringify(b);
    try { if (navigator.sendBeacon(API, new Blob([body], { type: "text/plain" }))) return; } catch (e) { /* fall through */ }
    try { fetch(API, { method: "POST", body: body, keepalive: true, mode: "no-cors" }); } catch (e) { /* tracking must never break the page */ }
  }
  send("view");
  function leave() { if (LEFT) return; LEFT = true; send("leave"); }
  addEventListener("pagehide", leave);
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden") leave(); });

  // ── Settings ─────────────────────────────────────────────
  var GA_ID = "";            // GA4 measurement ID, e.g. "G-XXXXXXXXXX". Empty = analytics off (events still queue in dataLayer).

  // ── GA4 ──────────────────────────────────────────────────
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  if (GA_ID) {
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + GA_ID;
    document.head.appendChild(s);
    window.gtag("js", new Date());
    window.gtag("config", GA_ID);
  }
  var page = (location.pathname.split("/").pop() || "index").replace(/\.html$/, "") || "index";
  function where(el) { var s = el.closest("section,header,footer"); return s ? (s.id || s.tagName.toLowerCase()) : "page"; }
  function track(name, params) {
    params = params || {};
    params.page = page;
    try { window.gtag("event", name, params); } catch (e) { /* analytics must never break the page */ }
  }

  // Every link/button click that matters, tracked once at the document level.
  document.addEventListener("click", function (e) {
    var a = e.target.closest("a,button");
    if (!a || a.type === "submit") return;
    var href = a.getAttribute("href") || "";
    var label = (a.dataset.cta || a.innerText || "").replace(/\s+/g, " ").trim().slice(0, 60);
    if (/calendar\.app\.google|calendly\.com|cal\.com/.test(href)) {
      track("demo_booking_click", { cta: label, location: where(a) });
      send("cta", { cta: label || "Book a call", dest: href });
    } else if (/^mailto:/.test(href)) {
      track("email_click", { location: where(a) });
      send("cta", { cta: label || "email", dest: href });
    } else if (a.classList.contains("btn") || a.classList.contains("link-cta") || a.dataset.cta) {
      track("cta_click", { cta: label, location: where(a), destination: href });
      send("cta", { cta: label, dest: href });
    }
  });
})();
