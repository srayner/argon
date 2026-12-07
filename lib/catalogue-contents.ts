export type ContentsCategory = {
  id: string;
  name: string | null;
  parentId: string | null;
  productCount: number;
};

export type ContentsEntry = {
  id: string;
  name: string;
  productCount: number;
  children: ContentsEntry[];
};

const byName = (a: ContentsEntry, b: ContentsEntry) =>
  a.name.localeCompare(b.name, "en", { sensitivity: "base" });

export const buildContents = (categories: ContentsCategory[]): ContentsEntry[] => {
  const children = new Map<string | null, ContentsCategory[]>();
  for (const category of categories) {
    const siblings = children.get(category.parentId) ?? [];
    siblings.push(category);
    children.set(category.parentId, siblings);
  }

  const build = (parentId: string | null): ContentsEntry[] =>
    (children.get(parentId) ?? [])
      .map((category) => ({
        id: category.id,
        name: category.name ?? "",
        productCount: category.productCount,
        children: build(category.id),
      }))
      .filter((entry) => entry.productCount > 0 || entry.children.length > 0)
      .sort(byName);

  return build(null);
};
