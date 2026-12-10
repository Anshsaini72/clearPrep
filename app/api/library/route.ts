import { prisma } from "../../lib/prisma";

export async function GET() {
  try {
    const [quizzes, documents] = await Promise.all([
      prisma.dppQuiz.findMany({
        where: { published: true },
        include: { questions: { orderBy: { position: "asc" } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.libraryDocument.findMany({ orderBy: { createdAt: "desc" } }),
    ]);
    return Response.json({ quizzes, documents });
  } catch (error) {
    console.error("Could not load the public DPP library from PostgreSQL.", error);
    return Response.json({ error: "The DPP library is temporarily unavailable. Check the PostgreSQL connection and apply the Prisma migrations." }, { status: 503 });
  }
}
