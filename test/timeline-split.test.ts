import { describe, expect, it } from "vitest";
import { TASK_CARD_KIND, TASK_TEXT_KIND } from "../shared/constants";
import { transformAssistantTaskDirectives } from "../shared/directive";

const split = (lines: string[]) =>
  transformAssistantTaskDirectives(lines.join("\n"), "complete")?.items.map((item) =>
    item.type === "plugin" && item.kind === TASK_TEXT_KIND
      ? (item.data as { text: string }).text
      : TASK_CARD_KIND,
  );

describe("splitting a reply around ::task lines", () => {
  it.each([
    ["a backtick block", ["```md", '::task{key="PROD-1"}', "```"]],
    ["a tilde block", ["~~~", '::task{key="PROD-1"}', "~~~"]],
    ["a longer fence quoting a shorter one", ["````", "```", '::task{key="PROD-1"}', "````"]],
    ["a block opened on a list marker line", ["- ```", '  ::task{key="PROD-1"}', "  ```"]],
    ["a block that is still streaming", ["```", '::task{key="PROD-1"}']],
  ])("leaves a reply that only quotes the directive in %s alone", (_name, lines) => {
    expect(split(["Write it like this:", "", ...lines])).toBeUndefined();
  });

  it("keeps a quoted directive inside its code block and still shows the real card", () => {
    const quoted = ["```", '::task{key="PROD-1"}', "```"];

    expect(split([...quoted, "", '::task{key="PROD-2"}', "Done."])).toEqual([
      quoted.join("\n"),
      TASK_CARD_KIND,
      "Done.",
    ]);
  });

  it("adds no empty prose rows around adjacent cards", () => {
    expect(split(['::task{key="PROD-1"}', "", '::task{key="PROD-2"}', ""])).toEqual([
      TASK_CARD_KIND,
      TASK_CARD_KIND,
    ]);
  });

  it("keeps the indentation of the prose after a card", () => {
    expect(
      split(["Before", '::task{key="PROD-1"}', "", "   - child", "- sibling", ""]),
    ).toEqual(["Before", TASK_CARD_KIND, "   - child\n- sibling"]);
  });
});
