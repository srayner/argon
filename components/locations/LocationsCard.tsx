import React from "react";
import Link from "next/link";
import { MdAddCircle } from "react-icons/md";
import { ICellRendererParams } from "ag-grid-community";
import { CardBody, CardHeader } from "../ui/card/ActionCard";
import SimpleDataGrid from "../ui/datagrid/SimpleDataGrid";
import { Stock } from "@/types/entities";

interface LocationsCardProps {
  stock: Stock[];
  e2e?: string;
  onAdd: () => void;
  onDelete: (stockId: string) => void;
  onEdit: (something: any) => void;
}

const LocationsCard: React.FC<LocationsCardProps> = ({
  stock,
  e2e = "",
  onAdd,
  onDelete,
  onEdit,
}) => {
  const columnDefs = [
    {
      headerName: "Location",
      field: "location.name",
      cellRenderer: (params: ICellRendererParams) => {
        return params.data ? (
          <Link href={`/dashboard/locations/${params.data.location.id}`}>
            {params.value}
          </Link>
        ) : (
          ""
        );
      },
    },
    { headerName: "Qty", field: "qty" },
    {
      headerName: "Actions",
      cellRenderer: "actionCellRenderer",
      cellRendererParams: {
        onDelete: (rowData: any) => {
          onDelete(rowData.id);
        },
        onEdit: (rowData: any) => {
          onEdit(rowData);
        },
      },
      width: 100,
      flex: 0,
      menuTabs: [],
      sortable: false,
    },
  ];

  return (
    <div className="w-full bg-white shadow-md rounded-lg" data-e2e={e2e}>
      <CardHeader
        title="Stock Locations"
        actions={[
          {
            icon: <MdAddCircle className="text-black-500 text-3xl" />,
            onClick: onAdd,
            e2e: "add-stock-button",
          },
        ]}
      />
      <CardBody>
        <SimpleDataGrid rowData={stock} columnDefs={columnDefs} />
      </CardBody>
    </div>
  );
};

export default LocationsCard;
