import { NextResponse } from "next/server";
import { runtime } from "@/server/config";
import {
  checkOrigin,
  SESSION_COOKIE,
  signToken,
  cookieOptions,
} from "@/server/security";
import { failure } from "@/server/http";
import { AppError } from "@/lib/model";
import { adminDestination } from "@/lib/admin-navigation";
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    if (!runtime().demo) throw new AppError("NOT_FOUND", "No disponible.", 404);
    const response = NextResponse.redirect(runtime().appUrl + adminDestination(new URL(request.url).searchParams.get("returnTo")), 303);
    response.cookies.set(
      SESSION_COOKIE,
      await signToken({ email: "demo@local.invalid" }, "admin"),
      cookieOptions(),
    );
    return response;
  } catch (error) {
    return failure(error);
  }
}
