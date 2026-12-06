import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MessageBody } from "@/features/coach/components/message-body";

const html = (text: string) => renderToStaticMarkup(createElement(MessageBody, { text }));

describe("MessageBody inline marks", () => {
  it("renders single stars as italics and double as bold", () => {
    const out = html("Try *TypeScript Fundamentals* and **Playwright**.");
    expect(out).toContain("<em>TypeScript Fundamentals</em>");
    expect(out).toContain("<strong>Playwright</strong>");
  });

  it("leaves list markers and maths alone", () => {
    expect(html("- one\n- two")).toContain("<li>one</li>");
    expect(html("2 * 3 * 4 is 24")).not.toContain("<em>");
  });
});
