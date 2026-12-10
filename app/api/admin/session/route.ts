import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  createAdminSession,
  hasAdminSession,
  isAdminPasswordConfigured,
  verifyAdminPassword,
} from "../../../lib/admin-auth";

export async function GET() {
  return NextResponse.json({
    configured: isAdminPasswordConfigured(),
    authenticated: await hasAdminSession(),
  });
}

export async function POST(request: Request) {
  if (!isAdminPasswordConfigured()) {
    return NextResponse.json({ error: "Set ADMIN_PASSWORD before enabling admin access." }, { status: 503 });
  }

  const body: unknown = await request.json().catch(() => null);
  const password = body && typeof body === "object" && "password" in body
    ? body.password
    : undefined;
  if (!verifyAdminPassword(password)) {
    return NextResponse.json({ error: "Incorrect admin password." }, { status: 401 });
  }

  const session = createAdminSession();
  const response = NextResponse.json({ authenticated: true });
  response.cookies.set(session.name, session.value, session.options);
  return response;
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.delete("clearprep-admin");
  return NextResponse.json({ authenticated: false });
}
