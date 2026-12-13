"use strict";

// Only the sandbox receives a marked, inert copy. Exports use the unmarked document.
const View = (() => {
  const widths = [1024, 768, 390];
  const limit = 1000000;
  const parse = source => new DOMParser().parseFromString(source, "text/html");
  const html = doc => "<!doctype html>\n" + doc.documentElement.outerHTML;
  const elements = doc => [doc.documentElement, doc.body, ...doc.body.querySelectorAll("*")];
  const escapeStyle = css => css.replace(/<\/style/gi, "<\\/style");

  async function read(files) {
    const pages = files.filter(file => /\.html?$/i.test(file.name));
    if (pages.length > 1 || files.some(file => !/\.(html?|css)$/i.test(file.name))
        || files.reduce((sum, file) => sum + file.size, 0) > limit) {
      throw Error("Choose one HTML page, CSS files, or both, up to 1 MB total.");
    }
    const sheets = new Map();
    for (const file of files.filter(file => /\.css$/i.test(file.name))) {
      if (sheets.has(file.name)) throw Error("Each stylesheet needs a distinct filename.");
      sheets.set(file.name, await file.text());
    }
    if (!pages.length) return [...sheets.values()].join("\n");
    const text = await pages[0].text();
    if (!sheets.size) return text;
    const doc = parse(text);
    const used = new Set();
    for (const link of doc.querySelectorAll('link[rel~="stylesheet" i]')) {
      const name = link.getAttribute("href")?.split(/[?#]/)[0].split("/").pop();
      if (!sheets.has(name)) continue;
      const style = doc.createElement("style");
      style.media = link.media;
      style.textContent = escapeStyle(sheets.get(name));
      link.replaceWith(style);
      used.add(name);
    }
    for (const [name, css] of sheets) {
      if (used.has(name)) continue;
      const style = doc.createElement("style");
      style.textContent = escapeStyle(css);
      doc.head.append(style);
    }
    return html(doc);
  }

  function preview(doc) {
    const copy = doc.cloneNode(true);
    elements(copy).forEach((el, i) => el.setAttribute("data-as-pos", i));
    copy.querySelectorAll("script,iframe,frame,frameset,object,embed,link,base,meta[http-equiv],portal,animate,set,animateTransform,animateMotion").forEach(el => el.remove());
    for (const el of copy.querySelectorAll("*")) {
      for (const attr of el.getAttributeNames()) {
        if (/^(on|autofocus$|autoplay$|ping$|target$|download$|formaction$|action$|srcdoc$)/i.test(attr)) el.removeAttribute(attr);
      }
      if (el.matches("a,area")) {
        if (el.hasAttribute("href") && !el.getAttribute("href").startsWith("#")) el.setAttribute("href", "#");
        el.removeAttribute("xlink:href");
      }
    }
    const policy = copy.createElement("meta");
    policy.httpEquiv = "Content-Security-Policy";
    policy.content = "default-src 'none'; style-src 'unsafe-inline'; img-src data:; font-src data:; base-uri 'none'; form-action 'none'";
    copy.head.prepend(policy);
    return html(copy);
  }

  function mount(host, source, width, title) {
    return new Promise((resolve, reject) => {
      const frame = document.createElement("iframe");
      frame.setAttribute("sandbox", "allow-same-origin");
      frame.title = title;
      frame.width = width;
      frame.height = 960;
      frame.referrerPolicy = "no-referrer";
      const timer = setTimeout(() => reject(Error("Preview timed out. Try a smaller static page.")), 12000);
      frame.onload = () => {
        clearTimeout(timer);
        const doc = frame.contentDocument;
        if (!doc?.body) return reject(Error("Unable to inspect this page in the sandbox."));
        doc.addEventListener("click", event => event.preventDefault(), true);
        doc.addEventListener("submit", event => event.preventDefault(), true);
        resolve(frame);
      };
      frame.srcdoc = source;
      host.replaceChildren(frame);
    });
  }

  async function measure(doc, inspect) {
    const original = elements(doc);
    if (original.length > 3500) throw Error("Select a smaller page with at most 3,500 elements.");
    const source = preview(doc);
    const host = document.createElement("div");
    host.className = "probe";
    host.inert = true;
    document.body.append(host);
    try {
      for (const width of widths) {
        const frame = await mount(host, source, width, "Layout measurement");
        const page = frame.contentDocument;
        page.getAnimations().forEach(animation => animation.pause());
        inspect(page, width);
      }
    } finally {
      host.remove();
    }
    return source;
  }

  function download(text, name, type) {
    const url = URL.createObjectURL(new Blob([text], {type: type + ";charset=utf-8"}));
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  return { widths, limit, parse, html, elements, read, preview, mount, measure, download, escapeStyle };
})();
