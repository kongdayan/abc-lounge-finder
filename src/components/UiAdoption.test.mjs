import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const readComponent = (name) => readFileSync(new URL(`./${name}.tsx`, import.meta.url), "utf8");

describe("@abc-lounge/ui host adoption", () => {
  it("uses Select for every enumerated filter and keeps the airport code as Input", () => {
    const source = readComponent("FilterGrid");

    expect(source).toMatch(/import \{ Field, Input, Select \} from "@abc-lounge\/ui"/);
    expect(source).toContain("<Select");
    expect(source).toContain("<Input");
    expect(source).not.toMatch(/<select\b/);
  });

  it("builds lounge cards from Card, Collapse, Tag and Descriptions", () => {
    const card = readComponent("LoungeCard");
    const detail = readComponent("LoungeDetail");

    for (const component of ["Card", "Collapse", "Tag"]) {
      expect(card).toContain(`<${component}`);
    }
    expect(detail).toContain("<Descriptions");
  });

  it("uses List, Skeleton, Spin and Empty for result states", () => {
    const source = readComponent("LoungeList");

    for (const component of ["List", "Skeleton", "Spin", "Empty"]) {
      expect(source).toContain(`<${component}`);
    }
  });

  it("uses Badge and Tag in result metadata", () => {
    const source = readComponent("ResultMeta");

    expect(source).toContain("<Badge");
    expect(source).toContain("<Tag");
  });

  it("removes superseded host selectors after component adoption", () => {
    const styles = readFileSync(new URL("../styles.css", import.meta.url), "utf8");

    for (const selector of [
      "search-box",
      "select-wrap",
      "chip-button",
      "modal-overlay",
      "modal-wide",
      "release-tag",
      "retry-button",
      "info-list",
      "card-detail-wrap",
    ]) {
      expect(styles).not.toMatch(new RegExp(`^\\.${selector}\\b`, "m"));
    }
  });
});
