import prisma from "@/app/prisma";
import { NextResponse, NextRequest } from "next/server";
import { catalogueColumnsSchema } from "@/schemas";
import { badRequest, categoryExists, notFound, unknownProperties } from "@/lib/save-catalogue-list";

export async function PUT(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const parsed = catalogueColumnsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return badRequest(parsed.error.issues[0].message);
  }
  const { columns } = parsed.data;

  try {
    if (!(await categoryExists(id))) {
      return notFound();
    }
    if (await unknownProperties(id, columns)) {
      return badRequest("A property doesn't belong to this category.");
    }

    await prisma.$transaction([
      prisma.catalogueColumn.deleteMany({ where: { categoryId: id } }),
      prisma.catalogueColumn.createMany({
        data: columns.map((column, position) => ({
          categoryId: id,
          position,
          propertyId: column.propertyId ?? null,
          productField: column.productField ?? null,
        })),
      }),
    ]);

    return NextResponse.json({ columns }, { status: 200 });
  } catch (error) {
    console.log(error);
    return NextResponse.json({ error: "An error occurred" }, { status: 500 });
  }
}
