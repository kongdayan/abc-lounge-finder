import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const appSource = readFileSync(new URL("../App.tsx", import.meta.url), "utf8");
const styles = readFileSync(new URL("../styles.css", import.meta.url), "utf8");

function declarationsFor(selector) {
  const declarations = new Map();
  const escapedSelector = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const rulePattern = new RegExp(`${escapedSelector}\\s*\\{([^}]*)\\}`, "g");

  for (const match of styles.matchAll(rulePattern)) {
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
