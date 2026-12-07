import { describe, expect, it } from "vitest";

import { jsonLd } from "@/lib/json-ld";

describe("jsonLd", () => {
  it("cannot be closed by text inside it", () => {
    const out = jsonLd({ description: "</script><script>alert(1)</script>" });
    expect(out).not.toContain("<");
    expect(JSON.parse(out).description).toBe("</script><script>alert(1)</script>");
  });
});
