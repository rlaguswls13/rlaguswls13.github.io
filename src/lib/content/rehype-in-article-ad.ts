import type { Element, Root } from "hast";

type RootChild = Root["children"][number];

const MIN_CONTENT_BLOCKS = 6;
const MIN_INSERT_INDEX = 2;

function isElement(node: RootChild): node is Element {
  return node.type === "element";
}

function hasClass(element: Element, className: string): boolean {
  const value = element.properties?.className;
  if (Array.isArray(value)) return value.includes(className);
  if (typeof value === "string") return value.split(/\s+/).includes(className);
  return false;
}

export function rehypeInArticleAd() {
  return (tree: Root) => {
    const contentBlocks: Array<{ treeIndex: number; element: Element }> = [];

    for (let i = 0; i < tree.children.length; i += 1) {
      const node = tree.children[i];
      if (!isElement(node)) continue;
      if (hasClass(node, "article-toc")) continue;
      contentBlocks.push({ treeIndex: i, element: node });
    }

    const total = contentBlocks.length;
    if (total < MIN_CONTENT_BLOCKS) return;

    const target = total * 0.55;
    const minIndex = Math.max(MIN_INSERT_INDEX, Math.floor(total * 0.45));
    const maxIndex = Math.min(total - 1, Math.ceil(total * 0.72));

    let chosen = -1;
    let bestDistance = Number.POSITIVE_INFINITY;

    for (let i = minIndex; i <= maxIndex; i += 1) {
      const tag = contentBlocks[i].element.tagName;
      if (tag !== "h2" && tag !== "h3") continue;
      const distance = Math.abs(i - target);
      if (distance < bestDistance) {
        bestDistance = distance;
        chosen = i;
      }
    }

    if (chosen === -1) {
      chosen = Math.max(MIN_INSERT_INDEX, Math.floor(target));
    }

    const adNode: Element = {
      type: "element",
      tagName: "in-article-ad",
      properties: {},
      children: [],
    };
    tree.children.splice(contentBlocks[chosen].treeIndex, 0, adNode);
  };
}
