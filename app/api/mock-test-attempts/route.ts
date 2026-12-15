import { NextResponse } from "next/server";
import { prisma } from "../../lib/prisma";

export async function GET() {
  try {
    const attempts = await prisma.mockTestAttempt.groupBy({
      by: ["testId"],
      _count: { _all: true },
    });

    const counts = Object.fromEntries(
      attempts.map((attempt) => [attempt.testId, attempt._count._all]),
    );

    return NextResponse.json({ counts });
  } catch (error) {
    console.error("Could not load mock test attempt counts.", error);
    return NextResponse.json(
      { error: "Attempt counts are temporarily unavailable. Apply the latest Prisma migration and try again." },
      { status: 503 },
    );
  }
}

export async function POST(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid attempt data." }, { status: 400 });
  }

  const data = body as Record<string, unknown>;
  if (typeof data.testId !== "string" || !data.testId.trim()
    || !Number.isInteger(data.score) || Number(data.score) < 0
    || !Number.isInteger(data.total) || Number(data.total) < 1
    || Number(data.score) > Number(data.total)) {
    return NextResponse.json({ error: "A valid test ID, score, and question total are required." }, { status: 400 });
  }

  try {
    await prisma.mockTestAttempt.create({
      data: {
        testId: data.testId.trim(),
        score: Number(data.score),
        total: Number(data.total),
      },
    });

    const count = await prisma.mockTestAttempt.count({
      where: { testId: data.testId.trim() },
    });

    return NextResponse.json({ testId: data.testId.trim(), count }, { status: 201 });
  } catch (error) {
    console.error("Could not record mock test attempt.", error);
    return NextResponse.json(
      { error: "This attempt could not be recorded. Apply the latest Prisma migration and try again." },
      { status: 503 },
    );
  }
}
