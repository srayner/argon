"use client";

import React from "react";
import { MdArrowUpward, MdArrowDownward, MdClose } from "react-icons/md";
import { CardHeader, CardBody } from "../ui/card/ActionCard";
import { CatalogueColumn, CatalogueRef, CatalogueSortKey, Property } from "@/types/entities";
import { columnKey } from "@/lib/catalogue";
import moveToPosition from "@/lib/move-to-position";
import useSavedList from "./useSavedList";
import { CatalogueOption, buttonClass, catalogueOptions, sendList } from "./options";

interface CatalogueCardProps {
  categoryId: string;
  properties: Property[];
  columns: CatalogueColumn[];
  sortKeys: CatalogueSortKey[];
  onChange: () => void | Promise<void>;
}

const MoveButtons: React.FC<{
  label: string;
  index: number;
  count: number;
  onMove: (target: number) => void;
}> = ({ label, index, count, onMove }) => (
  <>
    <button
      type="button"
      className={buttonClass}
      aria-label={`Move ${label} up`}
      disabled={index === 0}
      onClick={() => onMove(index - 1)}
    >
      <MdArrowUpward />
    </button>
    <button
      type="button"
      className={buttonClass}
      aria-label={`Move ${label} down`}
      disabled={index === count - 1}
      onClick={() => onMove(index + 1)}
    >
      <MdArrowDownward />
    </button>
  </>
);

const AddSelect: React.FC<{
  label: string;
  options: CatalogueOption[];
  onAdd: (option: CatalogueOption) => void;
}> = ({ label, options, onAdd }) =>
  options.length > 0 ? (
    <select
      aria-label={label}
      className="mt-2 w-full border border-zinc-300 rounded px-2 py-1.5 text-sm bg-white"
      value=""
      onChange={(event) => {
        const option = options.find((item) => item.key === event.target.value);
        if (option) {
          onAdd(option);
        }
      }}
    >
      <option value="">{label}…</option>
      {options.map((option) => (
        <option key={option.key} value={option.key}>
          {option.label}
        </option>
      ))}
    </select>
  ) : null;

const CatalogueCard: React.FC<CatalogueCardProps> = ({
  categoryId,
  properties,
  columns,
  sortKeys,
  onChange,
}) => {
  const options = catalogueOptions(properties);
  const label = (ref: CatalogueRef) =>
    options.find((option) => option.key === columnKey(ref))?.label ?? "";

  const columnList = useSavedList(
    columns.map(({ propertyId, productField }) => ({ propertyId, productField })),
    (next) => sendList(`/api/categories/${categoryId}/catalogue-columns`, { columns: next }),
    onChange
  );
  const sortList = useSavedList(
    sortKeys.map(({ propertyId, productField, direction }) => ({ propertyId, productField, direction })),
    (next) => sendList(`/api/categories/${categoryId}/catalogue-sort-keys`, { sortKeys: next }),
    onChange
  );

  const shown = columnList.list;
  const shownIds = new Set(shown.map(columnKey));
  const unshown = options.filter((option) => !shownIds.has(option.key));
  const keys = sortList.list;
  const keyIds = new Set(keys.map(columnKey));
  const unsorted = options.filter((option) => !keyIds.has(option.key));
  const error = columnList.error || sortList.error;

  return (
    <div className="w-full min-w-0 bg-white shadow-md rounded-lg" data-e2e="catalogue-settings">
      <CardHeader title="Catalogue" actions={[]} />
      <CardBody>
        <div className="flex flex-col gap-6">
          <section data-e2e="catalogue-columns">
            <h4 className="text-sm font-semibold mb-1">Columns</h4>
            {shown.length === 0 ? (
              <p className="text-sm text-zinc-500 h-10 flex items-center">
                No columns yet, so the catalogue shows Name.
              </p>
            ) : (
              <ol className="divide-y divide-zinc-200">
                {shown.map((column, index) => {
                  const name = label(column);
                  return (
                    <li key={columnKey(column)} className="flex items-center gap-3 h-10">
                      <span className="grow text-sm">{name}</span>
                      <MoveButtons
                        label={name}
                        index={index}
                        count={shown.length}
                        onMove={(target) => columnList.change(moveToPosition(shown, index, target))}
                      />
                      <button
                        type="button"
                        className={buttonClass}
                        aria-label={`Remove ${name} column`}
                        onClick={() => columnList.change(shown.filter((_, i) => i !== index))}
                      >
                        <MdClose />
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
            <AddSelect
              label="Add column"
              options={unshown}
              onAdd={(option) => columnList.change([...shown, option.ref])}
            />
          </section>

          <section data-e2e="catalogue-sort">
            <h4 className="text-sm font-semibold mb-1">Sort order</h4>
            {keys.length === 0 ? (
              <p className="text-sm text-zinc-500 h-10 flex items-center">
                By the first column, A→Z.
              </p>
            ) : (
              <ol className="divide-y divide-zinc-200">
                {keys.map((key, index) => {
                  const name = label(key);
                  return (
                    <li key={columnKey(key)} className="flex items-center gap-3 h-10">
                      <span className="grow text-sm">{name}</span>
                      <button
                        type="button"
                        className="px-2 py-0.5 rounded border border-zinc-300 text-xs hover:bg-zinc-100"
                        aria-label={`${name} order`}
                        onClick={() =>
                          sortList.change(
                            keys.map((item, i) =>
                              i === index
                                ? { ...item, direction: item.direction === "ASC" ? "DESC" : "ASC" }
                                : item
                            )
                          )
                        }
                      >
                        {key.direction === "ASC" ? "A→Z" : "Z→A"}
                      </button>
                      <MoveButtons
                        label={name}
                        index={index}
                        count={keys.length}
                        onMove={(target) => sortList.change(moveToPosition(keys, index, target))}
                      />
                      <button
                        type="button"
                        className={buttonClass}
                        aria-label={`Remove ${name} sort key`}
                        onClick={() => sortList.change(keys.filter((_, i) => i !== index))}
                      >
                        <MdClose />
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
            <AddSelect
              label="Add sort key"
              options={unsorted}
              onAdd={(option) => sortList.change([...keys, { ...option.ref, direction: "ASC" }])}
            />
          </section>
        </div>
        {error && (
          <p role="alert" className="mt-3 text-sm text-red-600">
            {error}
          </p>
        )}
      </CardBody>
    </div>
  );
};

export default CatalogueCard;
