import prisma from "@/app/prisma";
import { NextResponse } from "next/server";
import { buildContents } from "@/lib/catalogue-contents";

export async function GET() {
  try {
    const categories = await prisma.category.findMany({
      select: { id: true, name: true, parentId: true, _count: { select: { products: true } } },
    });

    return NextResponse.json(
      buildContents(
        categories.map(({ _count, ...category }) => ({ ...category, productCount: _count.products }))
      ),
      { status: 200 }
    );
  } catch (error) {
    console.log(error);
    return NextResponse.json({ error: "An error occurred" }, { status: 500 });
  }
}
