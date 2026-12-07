import { vi } from "vitest";
import { Property } from "@/types/entities";

export const property = (id: string, name: string): Property => ({
  id,
  name,
  type: "STRING",
  units: null,
  unitPosition: "SUFFIX",
  categoryId: "screws",
  createdAt: "2025-01-01T00:00:00.000Z",
  updatedAt: "2025-01-01T00:00:00.000Z",
});

export const properties = [property("head", "Head Type"), property("length", "Length")];

export const fetchMock = vi.fn();

export const sentBodies = () =>
  fetchMock.mock.calls.map(([url, init]) => [url, JSON.parse(init.body)]);

export const holdResponses = () => {
  const pending: ((response: Response) => void)[] = [];
  fetchMock.mockImplementation(() => new Promise((resolve) => pending.push(resolve)));
  return {
    count: () => pending.length,
    answer: (status: number) => pending.shift()!(new Response("{}", { status })),
  };
};
