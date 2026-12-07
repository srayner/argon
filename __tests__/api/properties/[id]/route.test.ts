/**
 * @vitest-environment node
 */
import { describe, it, expect, vi, beforeEach } from "vitest";
import { NextRequest } from "next/server";
import { PUT } from "@/app/api/properties/[id]/route";

type Row = {
  id: string;
  name: string;
  categoryId: string;
  position: number;
  showInCatalogue: boolean;
  createdAt: Date;
};

const db = vi.hoisted(() => ({ rows: [] as Row[] }));

vi.mock("@/app/prisma", () => {
  type OrderBy = Partial<Record<keyof Row, "asc" | "desc">>[];
  const compare = (a: unknown, b: unknown) =>
    a instanceof Date && b instanceof Date
      ? a.getTime() - b.getTime()
      : String(a).localeCompare(String(b), undefined, { numeric: true });
  const byOrder = (orderBy: OrderBy) => (a: Row, b: Row) => {
    for (const key of orderBy) {
      const [field, direction] = Object.entries(key)[0] as [keyof Row, "asc" | "desc"];
      const result = compare(a[field], b[field]);
      if (result !== 0) return direction === "asc" ? result : -result;
    }
    return 0;
  };
  const property = {
    findUnique: vi.fn(async ({ where }: { where: { id: string } }) => {
      const row = db.rows.find((r) => r.id === where.id);
      return row ? { ...row } : null;
    }),
    findMany: vi.fn(
      async ({ where, orderBy = [] }: { where: { categoryId: string }; orderBy?: OrderBy }) =>
        db.rows
          .filter((r) => r.categoryId === where.categoryId)
          .sort(byOrder(orderBy))
          .map((r) => ({ ...r }))
    ),
    update: vi.fn(async ({ where, data }: { where: { id: string }; data: Partial<Row> }) => {
      const row = db.rows.find((r) => r.id === where.id)!;
      Object.assign(row, data);
      return { ...row };
    }),
  };
  const client = { property, $transaction: vi.fn(async (fn: (tx: unknown) => unknown) => fn(client)) };
  return { __esModule: true, default: client };
});

const row = (id: string, categoryId: string, position: number, minute: number): Row => ({
  id,
  name: id,
  categoryId,
  position,
  showInCatalogue: true,
  createdAt: new Date(2025, 0, 1, 0, minute),
});

const put = (id: string, body: unknown) =>
  PUT(
    new NextRequest(`http://localhost/api/properties/${id}`, {
      method: "PUT",
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
    { params: Promise.resolve({ id }) }
  );

const order = (categoryId: string) =>
  db.rows
    .filter((r) => r.categoryId === categoryId)
    .sort((a, b) => a.position - b.position)
    .map((r) => `${r.id}@${r.position}`);

beforeEach(() => {
  db.rows = [
    row("drive", "screws", 0, 1),
    row("head", "screws", 1, 2),
    row("thread", "screws", 2, 3),
    row("length", "screws", 3, 4),
    row("material", "connectors", 0, 5),
    row("pitch", "connectors", 1, 6),
  ];
});

// Reordering: the moved property lands at the new position and the others close up around it
describe("PUT /api/properties/[id] position", () => {
  it("moves a property up one place", async () => {
    const res = await put("thread", { position: 1 });

    expect(res.status).toBe(200);
    expect(order("screws")).toEqual(["drive@0", "thread@1", "head@2", "length@3"]);
  });

  it("moves a property down one place", async () => {
    await put("drive", { position: 1 });

    expect(order("screws")).toEqual(["head@0", "drive@1", "thread@2", "length@3"]);
  });

  it("puts a position past the end at the end", async () => {
    await put("head", { position: 99 });

    expect(order("screws")).toEqual(["drive@0", "thread@1", "length@2", "head@3"]);
  });

  it("closes gaps left by deleted properties", async () => {
    db.rows = db.rows.filter((r) => r.id !== "head");

    await put("length", { position: 0 });

    expect(order("screws")).toEqual(["length@0", "drive@1", "thread@2"]);
  });

  it("orders tied positions by creation time", async () => {
    db.rows.reverse().forEach((r) => (r.position = 0));

    await put("length", { position: 1 });

    expect(order("screws")).toEqual(["drive@0", "length@1", "head@2", "thread@3"]);
  });

  it("leaves other categories alone", async () => {
    await put("length", { position: 0 });

    expect(order("connectors")).toEqual(["material@0", "pitch@1"]);
  });

  it("leaves visibility alone", async () => {
    db.rows.find((r) => r.id === "head")!.showInCatalogue = false;

    await put("head", { position: 3 });

    expect(db.rows.find((r) => r.id === "head")!.showInCatalogue).toBe(false);
  });

  it("returns the moved property", async () => {
    const res = await put("thread", { position: 0 });

    expect(await res.json()).toMatchObject({ id: "thread", position: 0 });
  });
});

// Visibility: only the flag changes
describe("PUT /api/properties/[id] showInCatalogue", () => {
  it("hides a property without changing the order", async () => {
    const res = await put("head", { showInCatalogue: false });

    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ id: "head", showInCatalogue: false });
    expect(order("screws")).toEqual(["drive@0", "head@1", "thread@2", "length@3"]);
  });

  it("shows a hidden property again", async () => {
    db.rows.find((r) => r.id === "head")!.showInCatalogue = false;

    await put("head", { showInCatalogue: true });

    expect(db.rows.find((r) => r.id === "head")!.showInCatalogue).toBe(true);
  });
});

// Errors: nothing changes
describe("PUT /api/properties/[id] errors", () => {
  it("returns 404 for an unknown property", async () => {
    const res = await put("missing", { position: 0 });

    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "Property not found" });
  });

  it.each([
    ["an empty body", {}, "Nothing to update."],
    ["a negative position", { position: -1 }, "Position cannot be negative."],
    ["an unknown field", { name: "Renamed" }, 'Unrecognized key: "name"'],
    ["a body that isn't JSON", "not json", "Invalid input: expected object, received null"],
  ])("returns 400 for %s", async (_, body, message) => {
    const before = JSON.stringify(db.rows);

    const res = await put("head", body);

    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: message });
    expect(JSON.stringify(db.rows)).toBe(before);
  });
});
