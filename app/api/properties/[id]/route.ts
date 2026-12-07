import prisma from "@/app/prisma";
import { PrismaClientKnownRequestError } from "@prisma/client/runtime/library";
import { NextResponse, NextRequest } from "next/server";
import { updatePropertyCatalogueSchema } from "@/schemas";
import moveToPosition from "@/lib/move-to-position";

export async function PUT(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const body = await request.json().catch(() => null);
  const parsed = updatePropertyCatalogueSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0].message }, { status: 400 });
  }

  const { showInCatalogue, position } = parsed.data;

  try {
    const property = await prisma.$transaction(async (tx) => {
      const existing = await tx.property.findUnique({ where: { id } });
      if (!existing) return null;

      if (position !== undefined) {
        const siblings = await tx.property.findMany({
          where: { categoryId: existing.categoryId },
          orderBy: [{ position: "asc" }, { createdAt: "asc" }, { id: "asc" }],
          select: { id: true, position: true },
        });
        const index = siblings.findIndex((sibling) => sibling.id === id);
        const reordered = moveToPosition(siblings, index, position);

        for (const [newPosition, sibling] of reordered.entries()) {
          if (sibling.position !== newPosition) {
            await tx.property.update({
              where: { id: sibling.id },
              data: { position: newPosition },
            });
          }
        }
      }

      if (showInCatalogue !== undefined) {
        return tx.property.update({ where: { id }, data: { showInCatalogue } });
      }

      return tx.property.findUnique({ where: { id } });
    });

    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    return NextResponse.json(property, { status: 200 });
  } catch (error) {
    console.log(error);
    return NextResponse.json({ error: "An error occurred" }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const deletedProperty = await prisma.property.delete({
      where: { id: params.id },
    });

    return NextResponse.json(deletedProperty, { status: 200 });
  } catch (error) {
    if (
      error instanceof PrismaClientKnownRequestError &&
      error.code === "P2025"
    ) {
      return NextResponse.json(
        { error: "Property not found" },
        { status: 404 }
      );
    }
    return NextResponse.json({ error: "An error occurred" }, { status: 500 });
  }
}
