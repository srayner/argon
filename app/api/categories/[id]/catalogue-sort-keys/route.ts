import prisma from "@/app/prisma";
import { NextResponse, NextRequest } from "next/server";
import { catalogueSortKeysSchema } from "@/schemas";
import { badRequest, categoryExists, notFound, unknownProperties } from "@/lib/save-catalogue-list";

export async function PUT(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const parsed = catalogueSortKeysSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return badRequest(parsed.error.issues[0].message);
  }
  const { sortKeys } = parsed.data;

  try {
    if (!(await categoryExists(id))) {
      return notFound();
    }
    if (await unknownProperties(id, sortKeys)) {
      return badRequest("A property doesn't belong to this category.");
    }

    await prisma.$transaction([
      prisma.catalogueSortKey.deleteMany({ where: { categoryId: id } }),
      prisma.catalogueSortKey.createMany({
        data: sortKeys.map((key, position) => ({
          categoryId: id,
          position,
          direction: key.direction,
          propertyId: key.propertyId ?? null,
          productField: key.productField ?? null,
        })),
      }),
    ]);

    return NextResponse.json({ sortKeys }, { status: 200 });
  } catch (error) {
    console.log(error);
    return NextResponse.json({ error: "An error occurred" }, { status: 500 });
  }
}
