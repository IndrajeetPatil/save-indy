import { describe, expect, test } from "vite-plus/test";

import { iconText, inlineIcons, makeIcon } from "./icons.ts";

describe(makeIcon, () => {
  test("draws a decorative SVG that assistive technology skips", () => {
    const icon = makeIcon("check");

    expect({
      hidden: icon.getAttribute("aria-hidden"),
      paths: icon.querySelectorAll("path").length > 0,
    }).toStrictEqual({ hidden: "true", paths: true });
  });
});

describe(inlineIcons, () => {
  test("draws the same icon as markup, for the build", () => {
    const markup = inlineIcons('<span data-icon="check"></span>');

    const parsed = new DOMParser().parseFromString(markup, "text/html").body
      .firstElementChild;

    expect(parsed?.isEqualNode(makeIcon("check"))).toBe(true);
  });

  test("leaves placeholders with unknown names alone", () => {
    const unknown = '<span data-icon="dragon"></span>';

    expect(inlineIcons(unknown)).toBe(unknown);
  });
});

describe(iconText, () => {
  test("reads as text, with the hidden part for screen readers", () => {
    const paragraph = document.createElement("p");

    paragraph.append(
      ...iconText({ icon: "check", hidden: "Answer: ", text: "`1`" }),
    );

    expect(paragraph.textContent).toBe("Answer: 1");
    expect(paragraph.querySelector("code")?.textContent).toBe("1");
  });
});
