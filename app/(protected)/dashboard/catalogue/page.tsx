"use client";

import { NextPage } from "next";
import { useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/components/ui/header/Header";
import { ContentsEntry } from "@/lib/catalogue-contents";

const Entries: React.FC<{ entries: ContentsEntry[] }> = ({ entries }) => (
  <ul className="pl-4 border-l border-zinc-200">
    {entries.map((entry) => (
      <li key={entry.id} className="py-1">
        {entry.productCount > 0 ? (
          <Link href={`/dashboard/catalogue/${entry.id}`} className="text-blue-700 hover:underline">
            {entry.name}
          </Link>
        ) : (
          <span className="text-zinc-600">{entry.name}</span>
        )}
        {entry.productCount > 0 && (
          <span className="ml-2 text-xs text-zinc-500">{entry.productCount}</span>
        )}
        {entry.children.length > 0 && <Entries entries={entry.children} />}
      </li>
    ))}
  </ul>
);

const CatalogueContentsPage: NextPage = () => {
  const [entries, setEntries] = useState<ContentsEntry[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch("/api/catalogue")
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then(setEntries)
      .catch(() => setFailed(true));
  }, []);

  if (failed) return <div>Couldn&apos;t load the catalogue.</div>;
  if (!entries) return <div>Loading...</div>;

  return (
    <>
      <Header caption="Catalogue" />
      <div className="bg-white shadow-md rounded-lg p-4 text-sm" data-e2e="catalogue-contents">
        {entries.length === 0 ? <p>No categories have products yet.</p> : <Entries entries={entries} />}
      </div>
    </>
  );
};

export default CatalogueContentsPage;
