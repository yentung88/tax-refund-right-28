import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";

const html = fs.readFileSync(new URL("../standalone.html", import.meta.url), "utf8");
const script = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];

function element(id = "") {
  const item = {
    id,
    value: "",
    hidden: false,
    className: "",
    textContent: "",
    innerHTML: "",
    style: {},
    children: [],
    attributes: {},
    focus() {},
    remove() {},
    setAttribute(name, value) { this.attributes[name] = value; },
    append(...nodes) { this.children.push(...nodes); },
    querySelectorAll(selector) {
      if (selector !== ".marker") return [];
      return this.children.filter((child) => child.className.includes("marker"));
    },
  };
  item.classList = {
    add(name) {
      if (!item.className.split(/\s+/).includes(name)) item.className += ` ${name}`;
    },
    toggle(name, force) {
      const names = new Set(item.className.split(/\s+/).filter(Boolean));
      if (force) names.add(name); else names.delete(name);
      item.className = [...names].join(" ");
    },
  };
  return item;
}

function setup() {
  const ids = [
    "a", "p", "reset", "print", "empty", "result", "timeline", "rule",
    "headline", "summary", "basis", "num", "unit", "stage", "bar",
    "context", "title", "status", "period", "end",
  ];
  const elements = Object.fromEntries(ids.map((id) => [id, element(id)]));
  let printCount = 0;
  const document = {
    getElementById(id) { return elements[id]; },
    createElement() { return element(); },
  };
  const window = { print() { printCount += 1; } };
  new Function("document", "window", script)(document, window);
  return { elements, getPrintCount: () => printCount };
}

test("standalone HTML contains revised rule and reminder", () => {
  assert.ok(script);
  assert.match(html, /C=D\("2016-12-18"\)/);
  assert.match(html, /第28條第3項\(行政法院實體確定判決\)/);
  assert.match(html, /第7項\(行為人明知無納稅義務\)/);
  assert.match(html, /id="print"/);
});

test("results update again after reset and re-entry", () => {
  const { elements: e } = setup();
  e.a.value = "taxpayer";
  e.p.value = "2016-12-19";
  e.p.oninput();
  assert.equal(e.result.hidden, false);
  assert.equal(e.timeline.hidden, false);
  assert.equal(e.headline.textContent, "10年");
  assert.match(e.summary.textContent, /民國115年12月18日/);

  e.reset.onclick();
  assert.equal(e.result.hidden, true);
  assert.equal(e.timeline.hidden, true);

  e.a.value = "government";
  e.p.value = "2021-12-18";
  e.a.onchange();
  assert.equal(e.result.hidden, false);
  assert.equal(e.headline.textContent, "15年");
  assert.match(e.title.textContent, /民國125年12月18日/);
});

test("print button invokes the browser print command", () => {
  const { elements: e, getPrintCount } = setup();
  e.print.onclick();
  assert.equal(getPrintCount(), 1);
});
