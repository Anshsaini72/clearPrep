import { z } from "zod";
import { createUploadthing, type FileRouter } from "uploadthing/next";
import { UploadThingError } from "uploadthing/server";
import { hasAdminSession } from "../../lib/admin-auth";
import { prisma } from "../../lib/prisma";

const upload = createUploadthing();

const pdfMetadata = z.object({
  title: z.string().trim().min(1).max(100),
  module: z.string().trim().min(1).max(100),
  subject: z.string().trim().min(1).max(50).default("General"),
  type: z.enum(["DPP_PDF", "MOCK_TEST_PDF"]),
});

export const ourFileRouter = {
  pdfUploader: upload(
    { pdf: { maxFileSize: "16MB", maxFileCount: 1 } },
    { awaitServerData: true },
  )
    .input(pdfMetadata)
    .middleware(async ({ input }) => {
      if (!await hasAdminSession()) throw new UploadThingError("Admin access required.");
      return input;
    })
    .onUploadComplete(async ({ metadata, file }) => {
      try {
        const document = await prisma.libraryDocument.create({
          data: {
            title: metadata.title,
            module: metadata.module,
            subject: metadata.subject,
            type: metadata.type,
            url: file.ufsUrl,
            key: file.key,
            fileName: file.name,
          },
        });
        return { id: document.id };
      } catch (error) {
        console.error("Could not save an uploaded PDF to PostgreSQL.", error);
        throw new UploadThingError("The PDF uploaded, but could not be added to the library. Check the PostgreSQL connection and Prisma migrations.");
      }
    }),
} satisfies FileRouter;

export type OurFileRouter = typeof ourFileRouter;
