import React, { useMemo } from "react";
import { AgGridReact } from "ag-grid-react";
import "ag-grid-community/styles/ag-grid.css";
import "ag-grid-community/styles/ag-theme-quartz.css";
import ActionCellRenderer from "./ActionCellRenderer";
import DeleteCellRenderer from "./DeleteCellRenderer";

interface SimpleDataGridProps {
  columnDefs: any;
  rowData: any;
  rowHeight?: number;
  autoHeight?: boolean;
}

const SimpleDataGrid: React.FC<SimpleDataGridProps> = ({
  columnDefs,
  rowData,
  rowHeight = 42,
  autoHeight = false,
}) => {
  const components = useMemo(
    () => ({
      actionCellRenderer: ActionCellRenderer,
      deleteCellRenderer: DeleteCellRenderer,
    }),
    []
  );

  const defaultColDef = useMemo(() => ({ flex: 1, minWidth: 100 }), []);

  return (
    <div className="ag-theme-quartz customGrid" style={autoHeight ? undefined : { height: 519 }}>
      <AgGridReact
        rowData={rowData}
        rowHeight={rowHeight}
        columnDefs={columnDefs}
        components={components}
        defaultColDef={defaultColDef}
        domLayout={autoHeight ? "autoHeight" : "normal"}
        getRowId={(params) => String(params.data.id)}
        suppressColumnVirtualisation={true}
      />
    </div>
  );
};

export default SimpleDataGrid;
