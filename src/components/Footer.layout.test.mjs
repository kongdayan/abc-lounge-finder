import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const appSource = readFileSync(new URL("../App.tsx", import.meta.url), "utf8");
const styles = readFileSync(new URL("../styles.css", import.meta.url), "utf8");

function stripMediaBlocks(css) {
  let result = "";
  let index = 0;

  while (index < css.length) {
    const mediaStart = css.indexOf("@media", index);
    if (mediaStart === -1) {
      result += css.slice(index);
      break;
    }
    result += css.slice(index, mediaStart);
    const openBrace = css.indexOf("{", mediaStart);
    if (openBrace === -1) break;
    let depth = 1;
    let cursor = openBrace + 1;
    while (cursor < css.length && depth > 0) {
      if (css[cursor] === "{") depth += 1;
      else if (css[cursor] === "}") depth -= 1;
      cursor += 1;
    }
    index = cursor;
  }

  return result;
}

function mediaBlockFor(query) {
  const start = styles.indexOf(`@media ${query}`);
  if (start === -1) return "";
  const openBrace = styles.indexOf("{", start);
  if (openBrace === -1) return "";
  let depth = 1;
  let cursor = openBrace + 1;
  while (cursor < styles.length && depth > 0) {
    if (styles[cursor] === "{") depth += 1;
    else if (styles[cursor] === "}") depth -= 1;
    cursor += 1;
  }
  return styles.slice(openBrace + 1, cursor - 1);
}

function declarationsFor(selector, css = stripMediaBlocks(styles)) {
  const declarations = new Map();
  const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const rulePattern = new RegExp(`${escapedSelector}\\s*\\{([^}]*)\\}`, "g");

  for (const match of css.matchAll(rulePattern)) {
    for (const declaration of match[1].split(";")) {
      const separator = declaration.indexOf(":");
      if (separator === -1) continue;
      declarations.set(
        declaration.slice(0, separator).trim(),
        declaration.slice(separator + 1).trim(),
      );
    }
  }

  return declarations;
}

describe("Footer desktop layout", () => {
  it("allows the results panel to shrink above the footer", () => {
    const contentStyles = declarationsFor(".content-grid");
    const resultsStyles = declarationsFor(".results");

    expect(contentStyles.get("min-height")).toBe("0");
    expect(resultsStyles.get("min-height")).toBe("0");
    expect(resultsStyles.get("overflow")).toBe("auto");
  });

  it("keeps the footer after the results and inside the app flow", () => {
    const contentStart = appSource.indexOf('className="content-grid"');
    const contentEnd = appSource.indexOf("</section>", contentStart);
    const footerStart = appSource.indexOf("<Footer", contentEnd);
    const footerStyles = declarationsFor(".site-footer");

    expect(contentStart).toBeGreaterThan(-1);
    expect(contentEnd).toBeGreaterThan(contentStart);
    expect(footerStart).toBeGreaterThan(contentEnd);
    expect(footerStyles.get("flex-shrink")).toBe("0");
    expect(footerStyles.has("position")).toBe(false);
  });
});

describe("Mobile results scrolling", () => {
  it("disables nested scroll trapping on .results at mobile/tablet widths", () => {
    const mobileStyles = mediaBlockFor("(max-width: 1024px)");
    const resultsStyles = declarationsFor(".results", mobileStyles);

    expect(resultsStyles.get("height")).toBe("auto");
    expect(resultsStyles.get("overflow")).toBe("visible");
    expect(resultsStyles.get("overscroll-behavior-y")).toBe("auto");
  });
});
