import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { verificarEsAdmin } from "@/lib/auth/guards";

const isAdminRoute = createRouteMatcher(["/admin(.*)"]);
const isAdminApiRoute = createRouteMatcher(["/api/analytics(.*)"]);
const isPublicRoute = createRouteMatcher([
  "/",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/producto/(.*)",
  "/robots.txt",
  "/sitemap.xml",
  "/api/webhooks(.*)",
  "/api/cron(.*)",
  "/api/ordenes(.*)",
  "/api/notificaciones(.*)",
  "/api/compras(.*)",
  "/api/admin(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  if (isAdminRoute(req)) {
    const session = await auth.protect();
    const esAdmin = await verificarEsAdmin(session.userId, session.sessionClaims);
    if (!esAdmin) {
      const url = new URL("/", req.url);
      return NextResponse.redirect(url);
    }
    return;
  }

  if (isAdminApiRoute(req)) {
    if (req.headers.has("api_key")) {
      return;
    }

    const { userId, sessionClaims } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const esAdmin = await verificarEsAdmin(userId, sessionClaims);
    if (!esAdmin) {
      return NextResponse.json(
        { error: "Permisos de administrador requeridos" },
        { status: 403 },
      );
    }

    return;
  }

  if (!isPublicRoute(req)) {
    if (req.nextUrl.pathname.startsWith("/api/")) {
      const { userId } = await auth();
      if (!userId) {
        return NextResponse.json({ error: "No autorizado" }, { status: 401 });
      }
    } else {
      await auth.protect();
    }
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files, unless found in search params
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|txt|xml)).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
