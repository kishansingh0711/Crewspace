import { describe, expect, it } from "vitest";
import { renderMarkdown } from "../lib/markdown";
describe("markdown", () => {
  it("escapes html", () => { expect(renderMarkdown("<script>alert(1)</script>")).not.toContain("<script>"); });
  it("renders headings, bold and lists", () => {
    const h = renderMarkdown("# Hi\n**bold**\n- a\n- [x] b");
    expect(h).toContain("<h2>Hi</h2>"); expect(h).toContain("<strong>bold</strong>"); expect(h).toContain("<li>a</li>"); expect(h).toContain("☑ b");
  });
  it("only links http(s)", () => {
    expect(renderMarkdown("[x](javascript:alert(1))")).not.toContain("<a ");
    expect(renderMarkdown("[x](https://a.com)")).toContain('rel="noopener noreferrer"');
  });
  it("cannot break out of href attributes", () => { expect(renderMarkdown('[x](https://a.com/"onmouseover="y)')).not.toContain('onmouseover="y'); });
});
