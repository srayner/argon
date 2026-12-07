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
    property: {
      aggregate: vi.fn(),
      create: vi.fn(),
    },
  },
}));

const aggregate = vi.mocked(prisma.property.aggregate);
const create = vi.mocked(prisma.property.create);

const post = (body: unknown) =>
  POST(
    new NextRequest("http://localhost/api/properties", {
      method: "POST",
      body: JSON.stringify(body),
    })
  );

beforeEach(() => {
  aggregate.mockReset();
  create.mockReset();
  create.mockImplementation((async ({ data }: { data: object }) => ({ id: "new", ...data })) as never);
});

// New properties go to the end of their category's order and are shown in the catalogue
describe("POST /api/properties", () => {
  it("adds a property after the category's last one", async () => {
    aggregate.mockResolvedValue({ _max: { position: 6 } } as never);

    const res = await post({ name: "Finish", type: "STRING", categoryId: "screws" });

    expect(res.status).toBe(201);
    expect(aggregate).toHaveBeenCalledWith({
      where: { categoryId: "screws" },
      _max: { position: true },
    });
    expect(await res.json()).toMatchObject({ name: "Finish", position: 7, showInCatalogue: true });
  });

  it("gives the first property in a category position 0", async () => {
    aggregate.mockResolvedValue({ _max: { position: null } } as never);

    const res = await post({ name: "Pitch", type: "NUMERIC", categoryId: "connectors" });

    expect(await res.json()).toMatchObject({ position: 0, showInCatalogue: true });
  });

  it("ignores a position or visibility sent by the client", async () => {
    aggregate.mockResolvedValue({ _max: { position: 2 } } as never);

    const res = await post({
      name: "Pitch",
      type: "NUMERIC",
      categoryId: "connectors",
      position: 0,
      showInCatalogue: false,
    });

    expect(await res.json()).toMatchObject({ position: 3, showInCatalogue: true });
  });
});
