"use client";

import React, { useMemo, useRef, useState } from "react";
import { MdAddCircle, MdDelete } from "react-icons/md";
import SimpleDataGrid from "../ui/datagrid/SimpleDataGrid";
import { CardHeader, CardBody } from "../ui/card/ActionCard";
import { Property } from "@/types/entities";

interface PropertiesListProps {
  properties: Property[];
  onAddClicked: () => void;
  onChange: () => void | Promise<void>;
}

type DeleteCellProps = { data: Property; remove: (property: Property) => void };

const toTitleCase = (value: string) =>
  value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();

const formatUnits = ({ units, unitPosition }: Property) =>
  units ? `${units} (${unitPosition.toLowerCase()})` : "";

const DeleteCell: React.FC<DeleteCellProps> = ({ data, remove }) => (
  <div className="flex h-full items-center">
    <button
      type="button"
      className="p-1 rounded hover:bg-zinc-200"
      aria-label={`Delete ${data.name}`}
      onClick={() => remove(data)}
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
  const [error, setError] = useState("");
  const latestOnChange = useRef(onChange);
  latestOnChange.current = onChange;

  const columnDefs = useMemo(() => {
    const remove = async (property: Property) => {
      setError("");
      const response = await fetch(`/api/properties/${property.id}`, { method: "DELETE" });
      if (!response.ok) {
        setError(`Couldn't delete ${property.name}.`);
      }
      await latestOnChange.current();
    };

    return [
      { headerName: "Name", field: "name", minWidth: 125 },
      {
        headerName: "Type",
        field: "type",
        valueFormatter: ({ value }: { value: string }) => toTitleCase(value),
        width: 90,
        minWidth: 90,
        flex: 0,
      },
      {
        headerName: "Units",
        colId: "units",
        valueGetter: ({ data }: { data: Property }) => formatUnits(data),
        width: 110,
        minWidth: 110,
        flex: 0,
      },
      {
        headerName: "Actions",
        cellRenderer: DeleteCell,
        cellRendererParams: { remove },
        width: 80,
        minWidth: 80,
        flex: 0,
        sortable: false,
      },
    ];
  }, []);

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
        <SimpleDataGrid rowData={properties} columnDefs={columnDefs} autoHeight />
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
