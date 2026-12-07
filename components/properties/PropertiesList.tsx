"use client";

import React, { useMemo, useRef, useState } from "react";
import { MdAddCircle, MdArrowUpward, MdArrowDownward, MdDelete } from "react-icons/md";
import SimpleDataGrid from "../ui/datagrid/SimpleDataGrid";
import { CardHeader, CardBody } from "../ui/card/ActionCard";
import { Property } from "@/types/entities";
import { UpdatePropertyCatalogueValues } from "@/schemas";
import moveToPosition from "@/lib/move-to-position";

interface PropertiesListProps {
  properties: Property[];
  onAddClicked: () => void;
  onChange: () => void | Promise<void>;
}

type Change =
  | { id: string; method: "PUT"; values: UpdatePropertyCatalogueValues }
  | { id: string; method: "DELETE" };

type Row = Property & { isFirst: boolean; isLast: boolean };

type Handlers = {
  toggle: (id: string, showInCatalogue: boolean) => void;
  move: (id: string, step: number) => void;
  remove: (id: string) => void;
};

type CellProps = { data: Row; actions: Handlers };

const toTitleCase = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();

const formatUnits = ({ units, unitPosition }: Property) =>
  units ? `${units} (${unitPosition.toLowerCase()})` : "";

const buttonClass =
  "p-1 rounded text-lg hover:bg-zinc-200 disabled:opacity-30 disabled:hover:bg-transparent disabled:cursor-not-allowed";

const CatalogueCell: React.FC<CellProps> = ({ data, actions }) => (
  <div className="flex h-full items-center justify-center">
    <input
      type="checkbox"
      className="h-4 w-4"
      aria-label={`Show ${data.name} in catalogue`}
      checked={data.showInCatalogue}
      onChange={(event) => actions.toggle(data.id, event.target.checked)}
    />
  </div>
);

const ActionsCell: React.FC<CellProps> = ({ data, actions }) => (
  <div className="flex h-full items-center gap-1">
    <button
      type="button"
      className={buttonClass}
      aria-label={`Move ${data.name} up`}
      disabled={data.isFirst}
      onClick={() => actions.move(data.id, -1)}
    >
      <MdArrowUpward />
    </button>
    <button
      type="button"
      className={buttonClass}
      aria-label={`Move ${data.name} down`}
      disabled={data.isLast}
      onClick={() => actions.move(data.id, 1)}
    >
      <MdArrowDownward />
    </button>
    <button
      type="button"
      className={buttonClass}
      aria-label={`Delete ${data.name}`}
      onClick={() => actions.remove(data.id)}
    >
      <MdDelete className="text-red-400 hover:text-red-600" size={20} />
    </button>
  </div>
);

const PropertiesList: React.FC<PropertiesListProps> = ({
  properties,
  onAddClicked,
  onChange,
}) => {
  const [unsaved, setUnsaved] = useState<Property[] | null>(null);
  const [error, setError] = useState("");
  const queue = useRef<Change[]>([]);
  const saving = useRef(false);

  const shown = unsaved ?? properties;

  const send = async (change: Change) => {
    const response = await fetch(`/api/properties/${change.id}`, {
      method: change.method,
      ...(change.method === "PUT" && {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(change.values),
      }),
    });
    if (!response.ok) {
      throw new Error();
    }
  };

  const saveQueued = async () => {
    saving.current = true;
    while (queue.current.length > 0) {
      const change = queue.current.shift()!;
      try {
        await send(change);
      } catch {
        queue.current = [];
        setError("Couldn't save the change. It has been undone.");
      }
      if (queue.current.length === 0) {
        await Promise.resolve(onChange()).catch(() => {});
      }
    }
    setUnsaved(null);
    saving.current = false;
  };

  const change = (next: Property[], request: Change) => {
    setError("");
    setUnsaved(next);
    queue.current.push(request);
    if (!saving.current) {
      void saveQueued();
    }
  };

  const handlers = useRef<Handlers>(null!);
  handlers.current = {
    toggle: (id, showInCatalogue) =>
      change(
        shown.map((property) =>
          property.id === id ? { ...property, showInCatalogue } : property
        ),
        { id, method: "PUT", values: { showInCatalogue } }
      ),
    move: (id, step) => {
      const index = shown.findIndex((property) => property.id === id);
      const position = index + step;
      change(moveToPosition(shown, index, position), {
        id,
        method: "PUT",
        values: { position },
      });
    },
    remove: (id) =>
      change(
        shown.filter((property) => property.id !== id),
        { id, method: "DELETE" }
      ),
  };

  const actions = useMemo<Handlers>(
    () => ({
      toggle: (id, showInCatalogue) => handlers.current.toggle(id, showInCatalogue),
      move: (id, step) => handlers.current.move(id, step),
      remove: (id) => handlers.current.remove(id),
    }),
    []
  );

  const rows = useMemo<Row[]>(
    () =>
      shown.map((property, index) => ({
        ...property,
        isFirst: index === 0,
        isLast: index === shown.length - 1,
      })),
    [shown]
  );

  const columnDefs = useMemo(
    () => [
      {
        headerName: "Name",
        field: "name",
        flex: 1,
        minWidth: 125,
        sortable: false,
      },
      {
        headerName: "Type",
        field: "type",
        valueFormatter: ({ value }: { value: string }) => toTitleCase(value),
        width: 80,
        minWidth: 80,
        flex: 0,
        sortable: false,
      },
      {
        headerName: "Units",
        colId: "units",
        valueGetter: ({ data }: { data: Row }) => formatUnits(data),
        width: 90,
        minWidth: 90,
        flex: 0,
        sortable: false,
      },
      {
        headerName: "Catalogue",
        field: "showInCatalogue",
        cellRenderer: CatalogueCell,
        cellRendererParams: { actions },
        width: 100,
        flex: 0,
        sortable: false,
      },
      {
        headerName: "Actions",
        cellRenderer: ActionsCell,
        cellRendererParams: { actions },
        width: 92,
        minWidth: 92,
        flex: 0,
        sortable: false,
      },
    ],
    [actions]
  );

  return (
    <div
      className="w-full min-w-0 bg-white shadow-md rounded-lg compactGrid"
      data-e2e="properties-grid"
    >
      <CardHeader
        title="Properties"
        actions={[
          {
            e2e: "add-property-button",
            icon: <MdAddCircle className="text-black-500 text-3xl" />,
            onClick: onAddClicked,
          },
        ]}
      />

      <CardBody>
        <SimpleDataGrid rowData={rows} columnDefs={columnDefs} />
        {error && (
          <p role="alert" className="mt-2 text-sm text-red-600">
            {error}
          </p>
        )}
      </CardBody>
    </div>
  );
};

export default PropertiesList;
