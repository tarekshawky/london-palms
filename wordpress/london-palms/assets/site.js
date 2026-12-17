(function () {
  var root = document.documentElement;

  /* ---------- menu on phones ---------- */

  function toggleMenu(open) {
    var button = document.querySelector('[aria-controls="mobile-nav"]');
    var menu = document.getElementById("mobile-nav");
    if (!button || !menu) return;
    menu.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    button.querySelector(".icon").textContent = open ? "close" : "menu";
  }
  document.addEventListener("click", function (e) {
    if (e.target.closest('[aria-controls="mobile-nav"]')) toggleMenu(document.getElementById("mobile-nav").hidden);
  });

  /* ---------- contact form ---------- */

  function note(className, role, message) {
    var p = document.createElement("p");
    p.className = className;
    p.setAttribute("role", role);
    p.textContent = message;
    return p;
  }
  document.addEventListener("submit", function (e) {
    var form = e.target;
    if (!form.matches("form[data-contact]")) return;
    e.preventDefault();
    var text = form.dataset;
    var send = form.querySelector("button");
    var label = send.textContent;
    function fail(code) {
      send.parentNode.appendChild(note("text-body-sm text-error", "alert", text[code] || text.failed));
      send.disabled = false;
      send.textContent = label;
    }
    form.querySelectorAll('[role="alert"]').forEach(function (p) { p.remove(); });
    send.disabled = true;
    send.textContent = text.sending;
    fetch(location.pathname, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" } })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (r.ok) form.replaceWith(note("rise rounded-base bg-gold-soft p-4 text-title-md text-on-gold-soft", "status", text.done));
        else fail(r.error);
      })
      .catch(function () { fail("failed"); });
  });

  /* ---------- moving between pages without reloading ----------
   * A link to another page fetches that page and swaps in what differs. The server sends complete pages either way, so
   * search engines and browsers without JavaScript see ordinary links. Anything unexpected falls back to a normal visit.
   */

  var site = location.pathname.match(/^(.*?)\/(?:en|ar)(?:\/|$)/);
  if (!site || !window.fetch || !history.pushState) return;
  var HEAD = 'title, meta[name="description"], meta[name="robots"], meta[property^="og:"], meta[name^="twitter:"], link[rel="canonical"], link[hreflang], script[type="application/ld+json"]';
  var KEEP = 60000; // how long a fetched page may be shown again, in milliseconds
  var pages = {};
  var shown = location.pathname;
  var visit = 0;

  /** The address of a page of this website that the link opens here, or null. */
  function target(link) {
    if (!link || link.target || link.hasAttribute("download") || link.origin !== location.origin) return null;
    var rest = link.pathname.indexOf(site[1] + "/") === 0 ? link.pathname.slice(site[1].length) : "";
    return /^\/(en|ar)(\/[^/.]+)?$/.test(rest) && !link.search ? link : null;
  }

  function load(path) {
    var known = pages[path];
    if (known && Date.now() - known.at < KEEP) return known.page;
    var page = fetch(path, { headers: { Accept: "text/html" } }).then(function (r) {
      if (!r.ok || r.redirected || !/text\/html/.test(r.headers.get("Content-Type"))) throw new Error(String(r.status));
      return r.text();
    }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, "text/html");
      if (!doc.querySelector("main#top")) throw new Error("not a page of this website");
      // Start on the photo at the top straight away.
      var first = doc.querySelector('main img[fetchpriority="high"]');
      if (first) {
        doc.photo = new Image();
        doc.photo.sizes = first.sizes;
        doc.photo.srcset = first.srcset;
        doc.photo.src = first.src;
      }
      return doc;
    });
    pages[path] = { at: Date.now(), page: page };
    page.catch(function () { delete pages[path]; });
    return page;
  }

  /** Gives the photo at the top a moment to arrive, so that the page does not open with a gap. */
  function ready(doc) {
    if (!doc.photo || doc.photo.complete) return doc;
    return Promise.race([doc.photo.decode().catch(function () {}), new Promise(function (r) { setTimeout(r, 250); })]).then(function () { return doc; });
  }

  function swap(selector, doc) {
    var now = document.querySelectorAll(selector);
    var next = doc.querySelectorAll(selector);
    now.forEach(function (el, i) { if (next[i]) el.replaceWith(document.importNode(next[i], true)); });
  }

  function show(doc) {
    document.head.querySelectorAll(HEAD).forEach(function (el) { el.remove(); });
    doc.head.querySelectorAll(HEAD).forEach(function (el) { document.head.appendChild(document.importNode(el, true)); });
    toggleMenu(false);
    if (root.lang !== doc.documentElement.lang) swap("body > header, body > footer", doc);
    else swap("body > header nav, body > header a[hreflang]", doc);
    swap("main#top, #wp-admin-bar-edit", doc);
    ["lang", "dir", "style"].forEach(function (a) { root.setAttribute(a, doc.documentElement.getAttribute(a) || ""); });
    document.body.className = doc.body.className;
  }

  function scrollTo(y) {
    var to = null;
    if (y === null && location.hash) to = document.getElementById(location.hash.slice(1));
    if (to) to.scrollIntoView({ behavior: "instant" });
    else window.scrollTo({ top: y || 0, behavior: "instant" });
  }

  // Screen readers are told the name of the page, as they would be after an ordinary visit.
  var live = document.createElement("p");
  live.className = "sr-only";
  live.setAttribute("aria-live", "polite");
  document.body.appendChild(live);

  function go(url, push, y) {
    var mine = ++visit;
    var slow = setTimeout(function () { root.setAttribute("data-loading", ""); }, 150);
    load(url.pathname).then(ready).then(function (doc) {
      if (mine !== visit) return;
      if (push) {
        remember();
        history.pushState({ y: 0 }, "", url.href);
      }
      shown = url.pathname;
      show(doc);
      scrollTo(y);
      var main = document.getElementById("top");
      main.tabIndex = -1;
      main.focus({ preventScroll: true });
      live.textContent = document.title;
    }).catch(function () {
      if (mine !== visit) return;
      if (push) location.assign(url.href);
      else location.reload();
    }).then(function () {
      clearTimeout(slow);
      if (mine === visit) root.removeAttribute("data-loading");
    });
  }

  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var link = target(e.target.closest("a[href]"));
    if (!link || (link.pathname === shown && link.hash)) return;
    e.preventDefault();
    go(new URL(link.href), link.pathname !== shown, null);
  });

  // Back and forward, returning to the same place on the page.
  var saving;
  function remember() {
    clearTimeout(saving);
    history.replaceState({ y: window.scrollY }, "");
  }
  history.scrollRestoration = "manual";
  if (history.state && history.state.y) scrollTo(history.state.y);
  window.addEventListener("scroll", function () {
    clearTimeout(saving);
    saving = setTimeout(remember, 200);
  }, { passive: true });
  window.addEventListener("popstate", function (e) {
    clearTimeout(saving);
    var y = e.state ? e.state.y : null;
    if (location.pathname === shown) {
      visit++;
      scrollTo(y);
    } else go(new URL(location.href), false, y);
  });

  // Fetch a page as soon as the visitor is about to open it.
  var hover;
  var saver = navigator.connection && navigator.connection.saveData;
  function soon(e, wait) {
    var link = target(e.target.closest && e.target.closest("a[href]"));
    clearTimeout(hover);
    if (link && link.pathname !== shown && !saver) hover = setTimeout(function () { load(link.pathname).catch(function () {}); }, wait);
  }
  document.addEventListener("pointerover", function (e) { if (e.pointerType === "mouse") soon(e, 60); });
  document.addEventListener("pointerdown", function (e) { soon(e, 0); });
  document.addEventListener("focusin", function (e) { soon(e, 100); });
  pages[shown] = { at: Date.now(), page: Promise.resolve(document.cloneNode(true)) };
})();
