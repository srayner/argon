"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Catalogue } from "@/lib/catalogue";

interface CatalogueTableProps {
  catalogue: Catalogue;
}

const CatalogueTable: React.FC<CatalogueTableProps> = ({ catalogue }) => {
  const [zeroOnly, setZeroOnly] = useState(false);
  const { columns, rows } = catalogue;
  const shown = zeroOnly ? rows.filter((row) => row.qty === 0) : rows;

  return (
    <div className="w-full min-w-0 bg-white shadow-md rounded-lg p-4">
      {rows.length === 0 ? (
        <p className="text-sm">There are no products in this category.</p>
      ) : shown.length === 0 ? (
        <p className="text-sm">Every part is in stock.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm" data-e2e="catalogue-table">
            <thead>
              <tr className="border-b border-zinc-300 text-left">
                {columns.map((column) => (
                  <th key={column.key} scope="col" className="py-2 pr-4 font-semibold">
                    {column.label}
                  </th>
                ))}
                <th scope="col" className="py-2 text-right font-semibold">
                  Qty
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map((row) => (
                <tr
                  key={row.id}
                  className="border-b border-zinc-200"
                  data-zero-stock={row.qty === 0 || undefined}
                >
                  {columns.map((column, index) => (
                    <td key={column.key} className="py-2 pr-4">
                      {index === 0 ? (
                        <Link href={`/dashboard/products/${row.id}`} className="hover:underline">
                          {row.cells[column.key] || "—"}
                        </Link>
                      ) : (
                        row.cells[column.key]
                      )}
                    </td>
                  ))}
                  <td className="py-2 text-right tabular-nums font-medium">
                    {row.qty === 0 ? (
                      <span className="inline-block align-top min-w-6 px-1.5 rounded-full bg-red-600 text-white text-xs leading-5 text-center">
                        0
                      </span>
                    ) : (
                      row.qty
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <label className="flex items-center justify-end gap-2 text-sm mt-3">
        <input
          type="checkbox"
          className="h-4 w-4"
          checked={zeroOnly}
          onChange={(event) => setZeroOnly(event.target.checked)}
        />
        Show only zero stock
      </label>
    </div>
  );
};

export default CatalogueTable;
