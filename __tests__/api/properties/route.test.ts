/**
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { GET, POST } from "@/app/api/properties/route";
import prisma from "@/app/prisma";

vi.mock("@/app/prisma", () => ({
  __esModule: true,
  default: {
    property: { create: vi.fn(), count: vi.fn(), findMany: vi.fn() },
    catalogueColumn: { create: vi.fn(), createMany: vi.fn() },
  },
}));

const create = vi.mocked(prisma.property.create);

beforeEach(() => {
  vi.clearAllMocks();
  create.mockImplementation((async ({ data }: { data: object }) => ({ id: "new", ...data })) as never);
});

describe("POST /api/properties", () => {
  it("creates the property without making it a catalogue column", async () => {
    const res = await POST(
      new NextRequest("http://localhost/api/properties", {
        method: "POST",
        body: JSON.stringify({ name: "Finish", type: "STRING", categoryId: "screws" }),
      })
    );

    expect(res.status).toBe(201);
    expect(create).toHaveBeenCalledWith({
      data: { name: "Finish", type: "STRING", categoryId: "screws" },
    });
    expect(prisma.catalogueColumn.create).not.toHaveBeenCalled();
    expect(prisma.catalogueColumn.createMany).not.toHaveBeenCalled();
  });
});

describe("GET /api/properties", () => {
  it("lists a category's properties in the order they were created", async () => {
    vi.mocked(prisma.property.count).mockResolvedValue(1 as never);
    vi.mocked(prisma.property.findMany).mockResolvedValue([] as never);

    const res = await GET(new NextRequest("http://localhost/api/properties?categoryId=screws"));

    expect(res.status).toBe(200);
    expect(prisma.property.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ orderBy: [{ createdAt: "asc" }, { id: "asc" }] })
    );
  });
});
