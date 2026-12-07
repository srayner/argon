import prisma from "@/app/prisma";
import { NextResponse, NextRequest } from "next/server";
import { buildCatalogue } from "@/lib/catalogue";

export async function GET(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;

  try {
    const category = await prisma.category.findUnique({
      where: { id },
      include: {
        image: true,
        properties: true,
        catalogueColumns: { orderBy: { position: "asc" } },
        catalogueSortKeys: { orderBy: { position: "asc" } },
      },
    });

    if (!category) {
      return NextResponse.json({ error: "Category not found" }, { status: 404 });
    }

    const products = await prisma.product.findMany({
      where: { categoryId: id },
      include: {
        manufacturer: { select: { name: true } },
        supplier: { select: { name: true } },
        propertyValues: { select: { propertyId: true, valueString: true, valueNumeric: true } },
        stock: { select: { qty: true } },
      },
    });

    const catalogue = buildCatalogue({
      properties: category.properties,
      columns: category.catalogueColumns,
      sortKeys: category.catalogueSortKeys,
      products,
    });

    return NextResponse.json(
      { category: { id: category.id, name: category.name, image: category.image }, ...catalogue },
      { status: 200 }
    );
  } catch (error) {
    console.log(error);
    return NextResponse.json({ error: "An error occurred" }, { status: 500 });
  }
}
