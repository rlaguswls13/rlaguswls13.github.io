import type { Element, Root } from "hast";
import { describe, expect, it } from "vitest";
import { rehypeInArticleAd } from "@/lib/content/rehype-in-article-ad";

function el(tagName: string, className?: string[]): Element {
  return {
    type: "element",
    tagName,
    properties: className ? { className } : {},
    children: [{ type: "text", value: `${tagName}-node` }],
  };
}

function root(children: Root["children"]): Root {
  return { type: "root", children };
}

function tagNames(tree: Root): string[] {
  return tree.children
    .filter((node): node is Element => node.type === "element")
    .map((node) => node.tagName);
}

describe("rehypeInArticleAd", () => {
  it("inserts one in-article-ad immediately before a midpoint heading after the TOC", () => {
    const tree = root([
      el("details", ["article-toc"]),
      el("h2"),
      el("p"),
      el("p"),
      el("h2"),
      el("p"),
      el("h2"),
      el("p"),
      el("h2"),
      el("p"),
    ]);

    rehypeInArticleAd()(tree);

    const tags = tagNames(tree);
    expect(tags.filter((tag) => tag === "in-article-ad")).toHaveLength(1);
    const adIndex = tags.indexOf("in-article-ad");
    expect(adIndex).toBeGreaterThan(2);
    expect(tags[adIndex + 1]).toBe("h2");
  });

  it("does not insert an ad into short articles with fewer than 6 content blocks", () => {
    const tree = root([
      el("details", ["article-toc"]),
      el("h2"),
      el("p"),
      el("p"),
      el("h2"),
      el("p"),
    ]);

    rehypeInArticleAd()(tree);

    expect(tagNames(tree)).not.toContain("in-article-ad");
  });

  it("falls back to inserting before a midpoint block when no heading lies in the midpoint band", () => {
    const tree = root([
      el("details", ["article-toc"]),
      el("h2"),
      el("p"),
      el("p"),
      el("p"),
      el("p"),
      el("p"),
      el("p"),
      el("p"),
      el("p"),
    ]);

    rehypeInArticleAd()(tree);

    const tags = tagNames(tree);
    expect(tags.filter((tag) => tag === "in-article-ad")).toHaveLength(1);
    const adIndex = tags.indexOf("in-article-ad");
    expect(adIndex).toBeGreaterThanOrEqual(4);
    expect(adIndex).toBeLessThanOrEqual(6);
  });
});
