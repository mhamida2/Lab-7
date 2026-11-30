import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { InputError, mutate } from "@/lib/service";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const groups = await db.group.findMany({
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      include: {
        members: { orderBy: { id: "asc" } },
        expenses: { orderBy: [{ createdAt: "desc" }, { id: "desc" }], include: { shares: true } },
      },
    });
    return NextResponse.json(groups);
  } catch (error) {
    console.error(error);
    return NextResponse.json({ error: "Could not load groups. Check the database setup and try again." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const input = await request.json();
    if (!input || typeof input !== "object" || Array.isArray(input)) throw new InputError("Invalid request.");
    const result = await mutate(input);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    if (error instanceof InputError || error instanceof SyntaxError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return NextResponse.json({ error: "That member already exists." }, { status: 409 });
    }
    console.error(error);
    return NextResponse.json({ error: "Could not save. Please try again." }, { status: 500 });
  }
}
