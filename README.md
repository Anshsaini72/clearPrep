This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## DPP quizzes and PDF uploads

The DPP quiz and document library uses PostgreSQL through Prisma. Admin PDF uploads are stored by UploadThing; the database stores each file's URL and metadata.

1. Copy `.env.example` to `.env` and set `DATABASE_URL`, `DATABASE_URL_POOLED`, `ADMIN_PASSWORD`, and `UPLOADTHING_TOKEN`. Use the direct PostgreSQL URL for `DATABASE_URL` and the provider's pooled URL for `DATABASE_URL_POOLED`. For local development without a pooler, both can use the same URL.
2. Generate the Prisma client and apply the database migration:

   ```bash
   npm run db:generate
   npm run db:migrate
   ```

3. Start the app and open `/admin`. The configured admin password protects the DPP and PDF management APIs and UploadThing endpoint.

PDF uploads accept one PDF at a time, up to 16 MB. Both DPP PDFs and mock-test PDFs appear in the learner DPP library after upload.

### Production deployment

Configure `DATABASE_URL`, `DATABASE_URL_POOLED`, `ADMIN_PASSWORD`, and `UPLOADTHING_TOKEN` in your hosting provider's environment settings. `DATABASE_URL` is the direct PostgreSQL connection used by Prisma migrations; `DATABASE_URL_POOLED` is the pooled connection used by the app at runtime. Both URLs must point to the same database. Do not use SQLite or commit `.env` files.

Before or during the production release, run `npm run db:deploy` with `DATABASE_URL` set to that same production database. This applies the committed Prisma migrations and creates the tables required by the DPP library. Then redeploy/restart the app so it uses the migrated database. If the library still returns an error, check the deployment's server/function logs for the Prisma error; the browser message alone cannot distinguish an unreachable database from a missing migration.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
