import createMiddleware from "next-intl/middleware";
import { NextRequest } from "next/server";
import { routing } from "./src/i18n/routing";

const intlMiddleware = createMiddleware(routing);

export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.delete("accept-language");
  return intlMiddleware(new NextRequest(request, { headers }));
}

export const config = {
  matcher: ["/((?!api|admin|_next|.*\\..*).*)"],
};
