import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import PropertiesList from "@/components/properties/PropertiesList";
import { Property } from "@/types/entities";

const property = (id: string, name: string, position: number, showInCatalogue = true): Property => ({
  id,
  name,
  type: "STRING",
  units: null,
  unitPosition: "SUFFIX",
  position,
  showInCatalogue,
  categoryId: "screws",
  createdAt: "2025-01-01T00:00:00.000Z",
  updatedAt: "2025-01-01T00:00:00.000Z",
});

const properties = [
  property("head", "Head Type", 0),
  property("thread", "Thread", 1, false),
  property("length", "Length", 2),
];

const fetchMock = vi.fn();

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const cells = (colId: string) =>
  Array.from(document.querySelectorAll<HTMLElement>(".ag-row"))
    .filter((row) => row.querySelector(`[col-id="${colId}"]`))
    .sort((a, b) => Number(a.getAttribute("row-index")) - Number(b.getAttribute("row-index")))
    .map((row) => row.querySelector(`[col-id="${colId}"]`)!.textContent);

const names = () => cells("name");

const show = async (list: Property[], onChange: () => void = vi.fn()) => {
  render(<PropertiesList onAddClicked={vi.fn()} properties={list} onChange={onChange} />);
  await waitFor(() => expect(names()).toHaveLength(list.length));
};

const sentRequest = () => {
  const [url, init] = fetchMock.mock.calls[0];
  return { url, method: init.method, body: JSON.parse(init.body) };
};

describe("PropertiesList display", () => {
  it("lists each property with a checkbox showing whether it's a column", async () => {
    await show(properties, vi.fn());

    expect(screen.getByRole("checkbox", { name: "Show Head Type in catalogue" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Show Thread in catalogue" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Show Length in catalogue" })).toBeChecked();
    expect(names()).toEqual(["Head Type", "Thread", "Length"]);
  });

  it("can't move the first property up or the last one down", async () => {
    await show(properties, vi.fn());

    expect(screen.getByRole("button", { name: "Move Head Type up" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Move Head Type down" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Move Thread up" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Move Thread down" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Move Length up" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Move Length down" })).toBeDisabled();
  });

  it("can't move a property that is the only one", async () => {
    await show([properties[0]], vi.fn());

    expect(screen.getByRole("button", { name: "Move Head Type up" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Move Head Type down" })).toBeDisabled();
  });

  it("shows each property's units and which side of the value they go", async () => {
    await show(
      [
        { ...properties[0], units: "mm", unitPosition: "SUFFIX" },
        { ...properties[1], units: "£", unitPosition: "PREFIX" },
        properties[2],
      ]
    );

    expect(cells("units")).toEqual(["mm (suffix)", "£ (prefix)", ""]);
  });
});

describe("PropertiesList saving", () => {
  it("hides a property when it's unticked", async () => {
    const onChange = vi.fn();
    await show(properties, onChange);

    await userEvent.click(screen.getByRole("checkbox", { name: "Show Head Type in catalogue" }));

    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
    expect(sentRequest()).toEqual({
      url: "/api/properties/head",
      method: "PUT",
      body: { showInCatalogue: false },
    });
  });

  it("shows a property when it's ticked", async () => {
    const onChange = vi.fn();
    await show(properties, onChange);

    await userEvent.click(screen.getByRole("checkbox", { name: "Show Thread in catalogue" }));

    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
    expect(sentRequest().body).toEqual({ showInCatalogue: true });
  });

  it.each([
    ["up", "Move Thread up", { position: 0 }],
    ["down", "Move Thread down", { position: 2 }],
  ])("moves a property %s one place", async (_, button, body) => {
    const onChange = vi.fn();
    await show(properties, onChange);

    await userEvent.click(screen.getByRole("button", { name: button }));

    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
    expect(sentRequest()).toEqual({ url: "/api/properties/thread", method: "PUT", body });
  });

  it("deletes a property", async () => {
    const onChange = vi.fn();
    await show(properties, onChange);

    await userEvent.click(screen.getByRole("button", { name: "Delete Thread" }));

    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
    expect(fetchMock.mock.calls[0]).toEqual(["/api/properties/thread", { method: "DELETE" }]);
  });

  it("puts a property back when it couldn't be deleted", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 500 }));
    await show(properties);

    await userEvent.click(screen.getByRole("button", { name: "Delete Thread" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("It has been undone.");
    await waitFor(() => expect(names()).toEqual(["Head Type", "Thread", "Length"]));
  });

  it("says when a change couldn't be saved and goes back to the saved state", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 500 }));
    const onChange = vi.fn();
    await show(properties, onChange);

    await userEvent.click(screen.getByRole("checkbox", { name: "Show Head Type in catalogue" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Couldn't save the change. It has been undone."
    );
    expect(screen.getByRole("checkbox", { name: "Show Head Type in catalogue" })).toBeChecked();
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});

describe("PropertiesList while saving", () => {
  const deferred = () => {
    const pending: ((response: Response) => void)[] = [];
    fetchMock.mockImplementation(() => new Promise((resolve) => pending.push(resolve)));
    return {
      count: () => pending.length,
      answer: (status: number) => pending.shift()!(new Response("{}", { status })),
    };
  };

  it("shows a tick change before it's saved and keeps the controls usable", async () => {
    deferred();
    await show(properties, vi.fn());

    await userEvent.click(screen.getByRole("checkbox", { name: "Show Head Type in catalogue" }));

    expect(screen.getByRole("checkbox", { name: "Show Head Type in catalogue" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Show Length in catalogue" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Move Length up" })).toBeEnabled();
  });

  it("removes a deleted property before the delete is saved", async () => {
    deferred();
    await show(properties);

    await userEvent.click(screen.getByRole("button", { name: "Delete Thread" }));

    await waitFor(() => expect(names()).toEqual(["Head Type", "Length"]));
  });

  it("shows a move before it's saved", async () => {
    deferred();
    await show(properties, vi.fn());

    await userEvent.click(screen.getByRole("button", { name: "Move Length up" }));

    expect(names()).toEqual(["Head Type", "Length", "Thread"]);
    expect(screen.getByRole("button", { name: "Move Thread down" })).toBeDisabled();
  });

  it("sends quick changes one at a time, in order, then reloads once", async () => {
    const server = deferred();
    const onChange = vi.fn();
    await show(properties, onChange);

    await userEvent.click(screen.getByRole("button", { name: "Move Length up" }));
    await userEvent.click(screen.getByRole("button", { name: "Move Length up" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Show Thread in catalogue" }));

    expect(names()).toEqual(["Length", "Head Type", "Thread"]);
    expect(server.count()).toBe(1);

    server.answer(200);
    await waitFor(() => expect(server.count()).toBe(1));
    server.answer(200);
    await waitFor(() => expect(server.count()).toBe(1));
    server.answer(200);

    await waitFor(() => expect(onChange).toHaveBeenCalledTimes(1));
    expect(fetchMock.mock.calls.map(([url, init]) => [url, JSON.parse(init.body)])).toEqual([
      ["/api/properties/length", { position: 1 }],
      ["/api/properties/length", { position: 0 }],
      ["/api/properties/thread", { showInCatalogue: true }],
    ]);
  });

  it("drops the changes still waiting when one fails", async () => {
    const server = deferred();
    const onChange = vi.fn();
    await show(properties, onChange);

    await userEvent.click(screen.getByRole("button", { name: "Move Length up" }));
    await userEvent.click(screen.getByRole("checkbox", { name: "Show Head Type in catalogue" }));
    server.answer(500);

    expect(await screen.findByRole("alert")).toHaveTextContent("It has been undone.");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(names()).toEqual(["Head Type", "Thread", "Length"]));
    expect(screen.getByRole("checkbox", { name: "Show Head Type in catalogue" })).toBeChecked();
  });
});
