import { ZodError } from "zod";
import { NextResponse } from "next/server";
import { isAppError } from "@/lib/model";
export const json = (value: unknown, status = 200) =>
  NextResponse.json(value, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
export function failure(error: unknown) {
  if (isAppError(error))
    return json(
      { error: { code: error.code, message: error.message } },
      error.status,
    );
  if (error instanceof ZodError)
    return json(
      {
        error: {
          code: "VALIDATION",
          message: "Revisa los datos del formulario.",
          fields: error.issues.map((issue) => ({
            field: issue.path.join("."),
            message: issue.message,
          })),
        },
      },
      400,
    );
  return json(
    {
      error: {
        code: "SERVICE_UNAVAILABLE",
        message:
          "No se pudo completar la operación. Revisa la conexión y vuelve a intentarlo.",
      },
    },
    503,
  );
}
