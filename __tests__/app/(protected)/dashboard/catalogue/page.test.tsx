import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import CatalogueContentsPage from "@/app/(protected)/dashboard/catalogue/page";

vi.mock("next/navigation", () => ({ usePathname: () => "/dashboard/catalogue" }));

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Catalogue contents page", () => {
  it("shows the category tree, linking categories that have products", async () => {
    fetchMock.mockResolvedValue(
      Response.json([
        {
          id: "mech",
          name: "Mechanical",
          productCount: 0,
          children: [{ id: "screws", name: "Screws", productCount: 3, children: [] }],
        },
      ])
    );

    render(<CatalogueContentsPage />);

    expect(await screen.findByRole("link", { name: "Screws" })).toHaveAttribute(
      "href",
      "/dashboard/catalogue/screws"
    );
    expect(screen.getByText("Mechanical")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Mechanical" })).not.toBeInTheDocument();
  });

  it("says so when the catalogue can't be loaded", async () => {
    fetchMock.mockResolvedValue(Response.json({ error: "An error occurred" }, { status: 500 }));

    render(<CatalogueContentsPage />);

    expect(await screen.findByText("Couldn't load the catalogue.")).toBeInTheDocument();
  });

  it("says so when the request fails", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));

    render(<CatalogueContentsPage />);

    expect(await screen.findByText("Couldn't load the catalogue.")).toBeInTheDocument();
  });
});
