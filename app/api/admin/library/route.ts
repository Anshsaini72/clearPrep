import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { hasAdminSession } from "../../../lib/admin-auth";
import { prisma } from "../../../lib/prisma";

export async function GET() {
  if (!await hasAdminSession()) {
    return NextResponse.json({ error: "Admin access required." }, { status: 401 });
  }

  try {
    const [quizzes, documents] = await Promise.all([
      prisma.dppQuiz.findMany({
        include: { questions: { orderBy: { position: "asc" } } },
        orderBy: { createdAt: "desc" },
      }),
      prisma.libraryDocument.findMany({ orderBy: { createdAt: "desc" } }),
    ]);
    return NextResponse.json({ quizzes, documents });
  } catch (error) {
    console.error("Could not load the DPP library from PostgreSQL.", error);
    return NextResponse.json({ error: "Could not load the DPP library. Check the PostgreSQL connection and apply the Prisma migrations." }, { status: 503 });
  }
}

export async function POST(request: Request) {
  if (!await hasAdminSession()) {
    return NextResponse.json({ error: "Admin access required." }, { status: 401 });
  }

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid quiz data." }, { status: 400 });
  }

  const data = body as Record<string, unknown>;
  const title = typeof data.title === "string" ? data.title.trim() : "";
  const courseModule = typeof data.module === "string" ? data.module.trim() : "";
  const subject = typeof data.subject === "string" ? data.subject.trim() : "General";
  const minutes = data.minutes;
  const questions = data.questions;
  if (!title || title.length > 100 || !courseModule || courseModule.length > 100
    || !Number.isInteger(minutes) || Number(minutes) < 1 || Number(minutes) > 300
    || !Array.isArray(questions) || questions.length < 1 || questions.length > 50) {
    return NextResponse.json({ error: "Enter a title, module, duration, and 1–50 valid questions." }, { status: 400 });
  }

  const validQuestions = questions.every((question) => {
    if (!question || typeof question !== "object") return false;
    const item = question as Record<string, unknown>;
    return typeof item.prompt === "string" && item.prompt.trim().length > 0 && item.prompt.length <= 500
      && Array.isArray(item.options) && item.options.length === 4
      && item.options.every((option) => typeof option === "string" && option.trim().length > 0 && option.length <= 200)
      && Number.isInteger(item.correctIndex) && Number(item.correctIndex) >= 0 && Number(item.correctIndex) < 4
      && typeof item.explanation === "string" && item.explanation.length <= 500;
  });
  if (!validQuestions) {
    return NextResponse.json({ error: "Each question needs a prompt, four answer choices, a correct answer, and a short explanation." }, { status: 400 });
  }

  try {
    const quiz = await prisma.dppQuiz.create({
      data: {
        title,
        module: courseModule,
        subject,
        minutes: Number(minutes),
        questions: {
          create: (questions as Array<Record<string, unknown>>).map((question, position) => ({
            position,
            prompt: (question.prompt as string).trim(),
            options: (question.options as string[]).map((option) => option.trim()) as Prisma.InputJsonValue,
            correctIndex: Number(question.correctIndex),
            explanation: (question.explanation as string).trim(),
          })),
        },
      },
      include: { questions: true },
    });
    return NextResponse.json(quiz, { status: 201 });
  } catch (error) {
    console.error("Could not save a DPP quiz to PostgreSQL.", error);
    return NextResponse.json({ error: "Could not save the DPP quiz. Check the PostgreSQL connection and apply the Prisma migrations." }, { status: 503 });
  }
}

export async function PUT(request: Request) {
  if (!await hasAdminSession()) {
    return NextResponse.json({ error: "Admin access required." }, { status: 401 });
  }

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid update data." }, { status: 400 });
  }

  const data = body as Record<string, unknown>;
  if (typeof data.id !== "string" || typeof data.kind !== "string") {
    return NextResponse.json({ error: "A content ID and type are required." }, { status: 400 });
  }

  try {
    if (data.kind === "quiz") {
      const title = typeof data.title === "string" ? data.title.trim() : "";
      const courseModule = typeof data.module === "string" ? data.module.trim() : "";
      const subject = typeof data.subject === "string" ? data.subject.trim() : "General";
      const minutes = data.minutes;
      const questions = data.questions;
      if (!title || title.length > 100 || !courseModule || courseModule.length > 100
        || !Number.isInteger(minutes) || Number(minutes) < 1 || Number(minutes) > 300
        || !Array.isArray(questions) || questions.length < 1 || questions.length > 50) {
        return NextResponse.json({ error: "Enter a title, module, duration, and 1–50 valid questions." }, { status: 400 });
      }

      const validQuestions = questions.every((question) => {
        if (!question || typeof question !== "object") return false;
        const item = question as Record<string, unknown>;
        return typeof item.prompt === "string" && item.prompt.trim().length > 0 && item.prompt.length <= 500
          && Array.isArray(item.options) && item.options.length === 4
          && item.options.every((option) => typeof option === "string" && option.trim().length > 0 && option.length <= 200)
          && Number.isInteger(item.correctIndex) && Number(item.correctIndex) >= 0 && Number(item.correctIndex) < 4
          && typeof item.explanation === "string" && item.explanation.length <= 500;
      });
      if (!validQuestions) {
        return NextResponse.json({ error: "Each question needs a prompt, four answer choices, a correct answer, and a short explanation." }, { status: 400 });
      }

      const quiz = await prisma.$transaction(async (transaction) => {
        await transaction.dppQuestion.deleteMany({ where: { quizId: data.id as string } });
        await transaction.dppQuiz.update({
          where: { id: data.id as string },
          data: {
            title,
            module: courseModule,
            subject,
            minutes: Number(minutes),
          },
        });
        await transaction.dppQuestion.createMany({
          data: (questions as Array<Record<string, unknown>>).map((question, position) => ({
            quizId: data.id as string,
            position,
            prompt: (question.prompt as string).trim(),
            options: (question.options as string[]).map((option) => option.trim()) as Prisma.InputJsonValue,
            correctIndex: Number(question.correctIndex),
            explanation: (question.explanation as string).trim(),
          })),
        });
        return transaction.dppQuiz.findUnique({
          where: { id: data.id as string },
          include: { questions: { orderBy: { position: "asc" } } },
        });
      });
      if (!quiz) return NextResponse.json({ error: "DPP quiz not found." }, { status: 404 });
      return NextResponse.json(quiz);
    }

    if (data.kind === "document") {
      const title = typeof data.title === "string" ? data.title.trim() : "";
      const courseModule = typeof data.module === "string" ? data.module.trim() : "";
      const subject = typeof data.subject === "string" ? data.subject.trim() : "General";
      if (!title || title.length > 100 || !courseModule || courseModule.length > 100
        || (data.type !== "DPP_PDF" && data.type !== "MOCK_TEST_PDF")) {
        return NextResponse.json({ error: "Enter a valid title, module, subject, and PDF type." }, { status: 400 });
      }
      const document = await prisma.libraryDocument.update({
        where: { id: data.id },
        data: {
          title,
          module: courseModule,
          subject,
          type: data.type as "DPP_PDF" | "MOCK_TEST_PDF",
        },
      });
      return NextResponse.json(document);
    }

    return NextResponse.json({ error: "Unsupported content type." }, { status: 400 });
  } catch (error) {
    console.error("Could not update content in the DPP library.", error);
    return NextResponse.json({ error: "Could not update this item." }, { status: 503 });
  }
}

export async function DELETE(request: Request) {
  if (!await hasAdminSession()) {
    return NextResponse.json({ error: "Admin access required." }, { status: 401 });
  }

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || !("id" in body) || !("kind" in body)
    || typeof body.id !== "string" || typeof body.kind !== "string") {
    return NextResponse.json({ error: "A content ID and type are required." }, { status: 400 });
  }

  try {
    if (body.kind === "quiz") {
      await prisma.dppQuiz.delete({ where: { id: body.id } });
    } else if (body.kind === "document") {
      const document = await prisma.libraryDocument.findUnique({ where: { id: body.id } });
      if (!document) return NextResponse.json({ error: "PDF not found." }, { status: 404 });

      const { UTApi } = await import("uploadthing/server");
      const uploadthing = new UTApi();
      const deleted = await uploadthing.deleteFiles(document.key);
      if (!deleted.success) {
        console.error("UploadThing did not confirm PDF deletion.", document.key);
        return NextResponse.json({ error: "The PDF could not be removed from UploadThing." }, { status: 502 });
      }
      await prisma.libraryDocument.delete({ where: { id: document.id } });
    } else {
      return NextResponse.json({ error: "Unsupported content type." }, { status: 400 });
    }
  } catch (error) {
    console.error("Could not remove content from the DPP library.", error);
    return NextResponse.json({ error: "Could not remove this item. Check the database and UploadThing configuration." }, { status: 503 });
  }

  return NextResponse.json({ deleted: true });
}
