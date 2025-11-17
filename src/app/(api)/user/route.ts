import { NextResponse } from "next/server";
import prisma from "../../lib/prisma";

export async function POST(req: Request) {
  const { name, email, password, role } = await req.json();
  const user = await prisma.user.create({
    data: { name, email, password, role },
  });
  return NextResponse.json(user);
}

export async function GET() {
  const users = await prisma.user.findMany();
  return NextResponse.json(users);
}

