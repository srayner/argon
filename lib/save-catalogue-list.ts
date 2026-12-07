import prisma from "@/app/prisma";
import { NextResponse } from "next/server";

type Item = { propertyId?: string | null; productField?: string | null };

export async function unknownProperties(categoryId: string, items: Item[]) {
  const ids = items.flatMap((item) => (item.propertyId ? [item.propertyId] : []));
  if (ids.length === 0) return false;
  const found = await prisma.property.count({ where: { categoryId, id: { in: ids } } });
  return found !== ids.length;
}

export async function categoryExists(categoryId: string) {
  return (await prisma.category.count({ where: { id: categoryId } })) > 0;
}

export const badRequest = (message: string) =>
  NextResponse.json({ error: message }, { status: 400 });

export const notFound = () => NextResponse.json({ error: "Category not found" }, { status: 404 });
