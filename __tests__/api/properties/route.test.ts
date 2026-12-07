/**
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/properties/route";
import prisma from "@/app/prisma";

vi.mock("@/app/prisma", () => ({
  __esModule: true,
  default: {
    property: { create: vi.fn() },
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
