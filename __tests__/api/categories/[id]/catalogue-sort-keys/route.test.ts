/**
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { PUT } from "@/app/api/categories/[id]/catalogue-sort-keys/route";
import prisma from "@/app/prisma";

vi.mock("@/app/prisma", () => ({
  __esModule: true,
  default: {
    category: { count: vi.fn() },
    property: { count: vi.fn() },
    catalogueSortKey: {
      deleteMany: vi.fn((args: unknown) => ({ op: "deleteMany", args })),
      createMany: vi.fn((args: unknown) => ({ op: "createMany", args })),
    },
    $transaction: vi.fn(async (ops: unknown[]) => ops),
  },
}));

const categoryCount = vi.mocked(prisma.category.count);
const propertyCount = vi.mocked(prisma.property.count);
const transaction = vi.mocked(prisma.$transaction);

const put = (body: unknown) =>
  PUT(
    new NextRequest("http://localhost/api/categories/screws/catalogue-sort-keys", {
      method: "PUT",
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id: "screws" }) }
  );

beforeEach(() => {
  vi.clearAllMocks();
  categoryCount.mockResolvedValue(1 as never);
});

describe("PUT /api/categories/[id]/catalogue-sort-keys", () => {
  it("replaces the category's list, numbering it in the order sent", async () => {
    propertyCount.mockResolvedValue(1 as never);

    const res = await put({ sortKeys: [{ productField: "NAME", direction: "DESC" }, { propertyId: "head", direction: "ASC" }] });

    expect(res.status).toBe(200);
    expect(propertyCount).toHaveBeenCalledWith({ where: { categoryId: "screws", id: { in: ["head"] } } });
    expect(transaction.mock.calls[0][0]).toEqual([
      { op: "deleteMany", args: { where: { categoryId: "screws" } } },
      { op: "createMany", args: { data: [{ categoryId: "screws", position: 0, direction: "DESC", propertyId: null, productField: "NAME" }, { categoryId: "screws", position: 1, direction: "ASC", propertyId: "head", productField: null }] } },
    ]);
  });

  it("rejects a property from another category and changes nothing", async () => {
    propertyCount.mockResolvedValue(0 as never);

    const res = await put({ sortKeys: [{ propertyId: "head", direction: "ASC" }] });

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "A property doesn't belong to this category." });
    expect(transaction).not.toHaveBeenCalled();
  });

  it("returns 404 for a category that doesn't exist", async () => {
    categoryCount.mockResolvedValue(0 as never);

    const res = await put({ sortKeys: [] });

    expect(res.status).toBe(404);
    expect(transaction).not.toHaveBeenCalled();
  });

  it("returns 400 for an invalid body and changes nothing", async () => {
    const res = await put({ sortKeys: [{ direction: "ASC" }] });

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Give either a property or a product field." });
    expect(transaction).not.toHaveBeenCalled();
  });
});
