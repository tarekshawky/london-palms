/* The page editor and the photo pickers. Everything is kept in `page` and written to the form's hidden field. */
(function () {
  const { blocks: TYPES, icons: ICONS, t } = window.LP;
  const LANGS = ["en", "ar"];

  function el(tag, props = {}, ...children) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k.startsWith("on")) node.addEventListener(k.slice(2), v);
      else if (k in node && k !== "list") node[k] = v;
      else node.setAttribute(k, v);
    }
    node.append(...children.filter((c) => c !== null && c !== undefined));
    return node;
  }
  const button = (label, onclick, className = "button") => el("button", { type: "button", className, onclick }, label);

  /** Opens the media library; `done` gets the chosen file. */
  function choose(kind, done) {
    const frame = wp.media({ title: kind === "pdf" ? t.chooseFile : t.choose, library: { type: kind === "pdf" ? "application/pdf" : "image" }, button: { text: t.use }, multiple: false });
    frame.on("select", () => {
      const f = frame.state().get("selection").first().toJSON();
      done({ id: f.id, name: f.title || f.filename, url: kind === "pdf" ? "" : (f.sizes?.thumbnail ?? f).url });
    });
    // Show the photos already on the website first; uploading is the tab beside them.
    frame.on("open", () => frame.content.mode("browse"));
    frame.open();
  }

  /** The picture chosen now, with buttons to change or remove it. */
  function picker(kind, file, change) {
    const box = el("div", { className: "lp-pick" });
    const draw = (f) => box.replaceChildren(...[
      f?.url && el("img", { src: f.url, alt: "" }), f && el("span", {}, f.name),
      button(f ? t.change : kind === "pdf" ? t.chooseFile : t.choose, () => choose(kind, (n) => { draw(n); change(n); })),
      f && button(t.remove, () => { draw(null); change(null); }, "button-link button-link-delete"),
    ].filter(Boolean));
    draw(file);
    return box;
  }

  /* ---------- settings ---------- */

  document.querySelectorAll("[data-pick]").forEach((box) => {
    const input = box.querySelector("input");
    const now = Number(input.value) ? { name: box.dataset.name, url: box.dataset.url } : null;
    box.append(picker(box.dataset.pick, now, (f) => { input.value = f ? f.id : 0; }));
  });
  document.querySelectorAll("[data-ground]").forEach((input) => {
    const light = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)).reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
    const warn = el("small", { className: "lp-warn" });
    const check = () => {
      const [a, b] = [light(input.value), light(input.dataset.ground)];
      warn.textContent = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05) < 3 ? t.contrast : "";
    };
    input.after(warn);
    input.addEventListener("input", check);
    check();
  });

  /* ---------- page editor ---------- */

  const root = document.getElementById("lp-editor");
  if (!root) return;
  const store = document.getElementById("lp-page-data");
  const photos = JSON.parse(document.getElementById("lp-page-photos").textContent);
  const page = JSON.parse(store.value);
  const first = store.value;
  const open = new Set();
  let sending = false;
  const keep = () => { store.value = JSON.stringify(page); };
  store.form.addEventListener("submit", () => { sending = true; });
  addEventListener("beforeunload", (e) => { if (!sending && store.value !== first) e.preventDefault(); });

  function field(obj, key, label, { lang, long, count } = {}) {
    const input = el(long ? "textarea" : "input", { value: obj[key], dir: lang === "ar" ? "rtl" : "ltr", ...(long && { rows: 4 }) });
    const note = count && el("small");
    const show = () => {
      if (!count) return;
      note.textContent = `${input.value.trim().length} ${t.letters}`;
      note.className = input.value.trim().length < count[0] || input.value.trim().length > count[1] ? "lp-warn" : "";
    };
    input.addEventListener("input", () => { obj[key] = input.value; show(); keep(); });
    show();
    return el("label", { className: "lp-field" }, el("span", {}, lang ? `${label} (${lang.toUpperCase()})` : label), input, note);
  }
  const both = (obj, key, label, options) => LANGS.map((lang) => field(obj[lang], key, label, { ...options, lang }));
  const check = (obj, key, label) => el("label", { className: "lp-check lp-wide" },
    el("input", { type: "checkbox", checked: obj[key], onchange: (e) => { obj[key] = e.target.checked; keep(); } }), label);
  const photo = (obj, key, label) => el("div", { className: "lp-field lp-wide" }, el("span", {}, label),
    picker("image", obj[key] ? (photos[obj[key]] ?? { name: `#${obj[key]}` }) : null, (f) => { if (f) photos[f.id] = f; obj[key] = f ? f.id : 0; keep(); }));
  const hint = (text) => el("p", { className: "lp-hint lp-wide" }, text);

  /** Up, down and delete for one entry of a list. */
  function tools(list, i, redraw, extra = [], confirmText = "") {
    const move = (to) => { list.splice(to, 0, ...list.splice(i, 1)); keep(); redraw(); };
    const up = button("↑", () => move(i - 1));
    const down = button("↓", () => move(i + 1));
    up.disabled = i === 0;
    down.disabled = i === list.length - 1;
    up.title = up.ariaLabel = t.up;
    down.title = down.ariaLabel = t.down;
    const remove = button(t.delete, () => { if (!confirmText || confirm(confirmText)) { list.splice(i, 1); keep(); redraw(); } }, "button button-link-delete");
    return el("div", { className: "lp-tools" }, up, down, ...extra, remove);
  }

  function items(block) {
    const kind = TYPES[block.type].items;
    const box = el("div", { className: "lp-wide" });
    const draw = () => box.replaceChildren(
      ...block.items.map((it, i) => el("div", { className: "lp-item" },
        el("div", { className: "lp-bar" }, el("strong", {}, `${t.item} ${i + 1}`), tools(block.items, i, draw)),
        el("div", { className: "lp-grid" }, ...both(it, "title", t.title),
          ...(kind.includes("text") ? both(it, "text", block.type === "portfolio" ? t.area : t.text, { long: block.type !== "portfolio" }) : []),
          ...(kind.includes("points") ? both(it, "points", t.points, { long: true }) : []),
          kind.includes("icon") ? el("label", { className: "lp-field" }, el("span", {}, t.icon), el("select", { onchange: (e) => { it.icon = e.target.value; keep(); } },
            ...["", ...ICONS].map((n) => el("option", { value: n, selected: n === it.icon }, n ? n.replace(/_/g, " ") : t.none)))) : null,
          kind.includes("image") ? photo(it, "image", t.image) : null))),
      button(t.addItem, () => { block.items.push({ icon: "", image: 0, ...Object.fromEntries(LANGS.map((l) => [l, { title: "", text: "", points: "" }])) }); keep(); draw(); }));
    draw();
    return box;
  }

  const list = el("div");
  function sections() {
    const ar = document.documentElement.lang.startsWith("ar");
    list.replaceChildren(...page.blocks.map((b, i) => {
      const type = TYPES[b.type];
      const own = ar ? b.ar : b.en;
      const name = b.type === "hero" ? (ar ? page.ar : page.en).headline : own.title;
      const toggle = button(b.visible ? t.hide : t.show, () => { b.visible = !b.visible; keep(); sections(); });
      const box = el("div", { className: `lp-section${b.visible ? "" : " is-off"}` },
        el("div", { className: "lp-bar" },
          el("button", { type: "button", className: "lp-open", ariaExpanded: String(open.has(b.id)), onclick: () => { if (!open.delete(b.id)) open.add(b.id); sections(); } },
            el("span", { className: "lp-num" }, String(i + 1)),
            el("span", { className: "lp-name" }, el("strong", {}, name || type.name), el("small", {}, b.visible ? type.name : `${type.name} · ${t.hidden}`))),
          tools(page.blocks, i, sections, [toggle], t.confirm)));
      if (open.has(b.id)) {
        box.append(el("div", { className: "lp-body lp-grid" },
          b.type === "hero" ? hint(t.heroHint) : null, b.type === "portfolioTeaser" ? hint(t.teaserHint) : null,
          ...["eyebrow", "title", "body", "cta"].filter((k) => type.fields.includes(k)).flatMap((k) => both(b, k, t[k], { long: k === "body" })),
          type.fields.includes("image") ? photo(b, "image", t.image) : null, type.items ? items(b) : null));
      }
      return box;
    }));
  }
  sections();

  const kinds = el("select", { ariaLabel: t.add }, ...Object.entries(TYPES).map(([k, v]) => el("option", { value: k }, v.name)));
  const add = button(t.add, () => {
    const blank = () => ({ eyebrow: "", title: "", body: "", cta: "" });
    const id = `b-${Math.random().toString(36).slice(2, 10)}`;
    page.blocks.push({ id, type: kinds.value, visible: true, image: 0, en: blank(), ar: blank(), items: [] });
    open.add(id);
    keep();
    sections();
    list.lastElementChild.scrollIntoView({ block: "center" });
  }, "button button-primary");

  const group = (title, shown, ...children) => el("details", { open: shown }, el("summary", {}, title), el("div", { className: "lp-grid" }, ...children));
  root.replaceChildren(
    group(t.texts, true, hint(t.textsHint), ...both(page, "badge", t.badge), ...both(page, "headline", t.headline), ...both(page, "body", t.pageBody, { long: true }), ...both(page, "cta1", t.cta1), ...both(page, "cta2", t.cta2)),
    group(t.where, false, field(page, "titleAr", t.titleAr, { lang: "ar" }), check(page, "nav", t.nav), check(page, "footer", t.footer)),
    group(t.seo, false, ...both(page, "seoTitle", t.seoTitle, { count: [30, 60] }), ...both(page, "seoDesc", t.seoDesc, { long: true, count: [70, 160] }), check(page, "noindex", t.noindex), photo(page, "ogImage", t.ogImage)),
    el("h3", {}, t.sections), list, el("div", { className: "lp-add" }, kinds, add));
})();
