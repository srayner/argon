"use client";

import { NextPage } from "next";
import { use, useEffect, useState } from "react";
import Link from "next/link";
import Header from "@/components/ui/header/Header";
import CatalogueTable from "@/components/catalogue/CatalogueTable";
import { Catalogue } from "@/lib/catalogue";
import { Image } from "@/types/entities";

type CataloguePageProps = {
  params: Promise<{ id: string }>;
};

type CatalogueResponse = Catalogue & {
  category: { id: string; name: string; image: Image | null };
};

const CataloguePage: NextPage<CataloguePageProps> = (props) => {
  const { id } = use(props.params);
  const [catalogue, setCatalogue] = useState<CatalogueResponse | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    fetch(`/api/categories/${id}/catalogue`)
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then(setCatalogue)
      .catch(() => setFailed(true));
  }, [id]);

  if (failed) return <div>Couldn&apos;t load the catalogue.</div>;
  if (!catalogue) return <div>Loading...</div>;

  const { category } = catalogue;

  return (
    <>
      <Header caption={category.name}>
        <Link href={`/dashboard/categories/${category.id}`} className="text-sm">
          Category settings
        </Link>
      </Header>
      <div className="flex flex-col md:flex-row gap-5 items-start">
        {category.image && (
          <img
            src={category.image.href}
            alt={category.image.name}
            className="w-full md:w-60 rounded-lg shadow-md bg-white"
          />
        )}
        <CatalogueTable catalogue={catalogue} />
      </div>
    </>
  );
};

export default CataloguePage;
