import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const COOKIE_NAME = "clearprep-admin";
const SESSION_DURATION_SECONDS = 60 * 60 * 8;

function getAdminPassword() {
  return process.env.ADMIN_PASSWORD;
}

function sign(expiresAt: string, password: string) {
  return createHmac("sha256", password).update(`clearprep:${expiresAt}`).digest("hex");
}

function safeEqual(left: string, right: string) {
  const leftBuffer = Buffer.from(left);
  const rightBuffer = Buffer.from(right);
  return leftBuffer.length === rightBuffer.length && timingSafeEqual(leftBuffer, rightBuffer);
}

export function isAdminPasswordConfigured() {
  return Boolean(getAdminPassword());
}

export function verifyAdminPassword(candidate: unknown) {
  const password = getAdminPassword();
  return typeof candidate === "string" && Boolean(password) && safeEqual(candidate, password!);
}

export function createAdminSession() {
  const password = getAdminPassword();
  if (!password) throw new Error("ADMIN_PASSWORD is not configured.");
  const expiresAt = String(Math.floor(Date.now() / 1000) + SESSION_DURATION_SECONDS);
  return {
    name: COOKIE_NAME,
    value: `${expiresAt}.${sign(expiresAt, password)}`,
    options: {
      httpOnly: true,
      sameSite: "strict" as const,
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: SESSION_DURATION_SECONDS,
    },
  };
}

export async function hasAdminSession() {
  const password = getAdminPassword();
  if (!password) return false;

  const value = (await cookies()).get(COOKIE_NAME)?.value;
  const [expiresAt, signature, extra] = value?.split(".") ?? [];
  if (!expiresAt || !signature || extra || !/^\d+$/.test(expiresAt)) return false;
  if (Number(expiresAt) <= Math.floor(Date.now() / 1000)) return false;
  return safeEqual(signature, sign(expiresAt, password));
}
