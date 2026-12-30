/**
 * Safe DOM helpers for Obsidian community plugin compliance.
 * Replaces direct innerHTML / outerHTML / insertAdjacentHTML and static style assignments
 * while preserving exact runtime rendering for HTML, SVG, and table fragments.
 */

function parseHtmlNodes(html: string, target?: Element | null): Node[] {
  if (!html) return [];
  const trimmed = html.trimStart();
  if (!trimmed) return [document.createTextNode(html)];

  const parser = new DOMParser();

  // SVG inner content (e.g. setting <path>/... inside an <svg> element)
  const isSvgTarget =
    target != null &&
    (target.namespaceURI === "http://www.w3.org/2000/svg" || target.tagName.toLowerCase() === "svg");
  if (isSvgTarget && !/^<svg[\s>]/i.test(trimmed)) {
    const svgDoc = parser.parseFromString(
      `<svg xmlns="http://www.w3.org/2000/svg">${html}</svg>`,
      "image/svg+xml"
    );
    const svgRoot = svgDoc.documentElement;
    if (svgRoot && svgRoot.tagName.toLowerCase() === "svg") {
      return Array.from(svgRoot.childNodes).map((n) => document.importNode(n, true));
    }
  }

  // Table row/cell fragments must be wrapped so the HTML parser does not strip <tr>/<td>
  if (/^<(tr|td|th|thead|tbody|tfoot|colgroup|col)\b/i.test(trimmed)) {
    const wrap = /^<(td|th)\b/i.test(trimmed)
      ? `<table><tbody><tr>${html}</tr></tbody></table>`
      : /^<tr\b/i.test(trimmed)
        ? `<table><tbody>${html}</tbody></table>`
        : `<table>${html}</table>`;
    const doc = parser.parseFromString(wrap, "text/html");
    const container = /^<(td|th)\b/i.test(trimmed)
      ? doc.querySelector("tr")
      : /^<tr\b/i.test(trimmed)
        ? doc.querySelector("tbody")
        : doc.querySelector("table");
    if (container) {
      return Array.from(container.childNodes).map((n) => document.importNode(n, true));
    }
  }

  const doc = parser.parseFromString(html, "text/html");
  return Array.from(doc.body.childNodes).map((n) => document.importNode(n, true));
}

export function setSafeHtml(el: Element, html: string): void {
  const nodes = parseHtmlNodes(html, el);
  el.replaceChildren(...nodes);
}

export function replaceWithSafeHtml(el: Element, html: string): void {
  const nodes = parseHtmlNodes(html, el.parentElement);
  el.replaceWith(...nodes);
}

export function insertSafeHtml(
  el: Element,
  position: InsertPosition,
  html: string
): void {
  const nodes = parseHtmlNodes(html, position === "beforebegin" || position === "afterend" ? el.parentElement : el);
  if (position === "beforeend") {
    el.append(...nodes);
  } else if (position === "afterbegin") {
    el.prepend(...nodes);
  } else if (position === "beforebegin") {
    el.before(...nodes);
  } else if (position === "afterend") {
    el.after(...nodes);
  }
}

export function setCssTextSafe(el: HTMLElement | SVGElement, cssText: string): void {
  const props: Record<string, string> = {};
  for (const part of cssText.split(";")) {
    const idx = part.indexOf(":");
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) props[key] = val;
  }
  if (typeof el.setCssProps === "function") {
    el.setCssProps(props);
  }
}

export function applyCssProps(
  el: HTMLElement | SVGElement,
  props: Record<string, string>
): void {
  if (typeof el.setCssProps === "function") {
    el.setCssProps(props);
  }
}

export function setCssPropImportant(
  el: HTMLElement | SVGElement,
  prop: string,
  value: string,
  priority?: string
): void {
  if (priority) {
    el.style.setProperty(prop, value, priority);
  } else if (typeof el.setCssProps === "function") {
    el.setCssProps({ [prop]: value });
  } else {
    el.style.setProperty(prop, value);
  }
}
