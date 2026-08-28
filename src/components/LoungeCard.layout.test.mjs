import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const loungeCardSource = readFileSync(new URL("./LoungeCard.tsx", import.meta.url), "utf8");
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

describe("LoungeCard title visibility", () => {
  it("keeps the complete lounge title visible and wrappable", () => {
    const titleStyles = declarationsFor(".result-main strong");

    expect(titleStyles.get("display")).toBe("block");
    expect(titleStyles.get("white-space")).toBe("normal");
    expect(titleStyles.get("overflow-wrap")).toBe("anywhere");
    expect(titleStyles.get("overflow") ?? "visible").not.toBe("hidden");
    expect(titleStyles.get("text-overflow") ?? "clip").not.toBe("ellipsis");
  });

  it("keeps expand and favorite controls outside the title button", () => {
    const titleButtonStart = loungeCardSource.indexOf('className="result-card-toggle"');
    const titleButtonEnd = loungeCardSource.indexOf("</button>", titleButtonStart);
    const actionsStart = loungeCardSource.indexOf('className="result-card-actions"');
    const expandButton = loungeCardSource.indexOf("className={`expand-button", actionsStart);
    const favoriteButton = loungeCardSource.indexOf("className={`fav-button", actionsStart);

    expect(titleButtonStart).toBeGreaterThan(-1);
    expect(titleButtonEnd).toBeGreaterThan(titleButtonStart);
    expect(actionsStart).toBeGreaterThan(titleButtonEnd);
    expect(expandButton).toBeGreaterThan(actionsStart);
    expect(favoriteButton).toBeGreaterThan(actionsStart);
  });

  it("gives the title and controls separate layout rows", () => {
    const rowStyles = declarationsFor(".result-card-row");
    const titleButtonStyles = declarationsFor(".result-card-toggle");
    const actionStyles = declarationsFor(".result-card-actions");

    expect(rowStyles.get("grid-template-columns")).toBe("minmax(0, 1fr)");
    expect(titleButtonStyles.get("grid-template-areas")).toBe('"code main"');
    expect(titleButtonStyles.get("grid-template-areas")).not.toMatch(/badge|chevron/);
    expect(actionStyles.get("display")).toBe("grid");
  });
});
