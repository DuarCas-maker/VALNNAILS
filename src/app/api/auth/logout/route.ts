import { NextResponse } from "next/server";
import { runtime } from "@/server/config";
import { checkOrigin, cookieOptions, SESSION_COOKIE } from "@/server/security";
import { failure } from "@/server/http";
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const response = NextResponse.redirect(runtime().appUrl + "/admin", 303);
    response.cookies.set(SESSION_COOKIE, "", { ...cookieOptions(), maxAge: 0 });
    response.cookies.set("agenda_password", "", { ...cookieOptions(), maxAge: 0 });
    return response;
  } catch (error) {
    return failure(error);
  }
}
