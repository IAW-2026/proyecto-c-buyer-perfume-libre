import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isAdminRoute = createRouteMatcher(["/admin(.*)"]);
const isAdminApiRoute = createRouteMatcher(["/api/analytics(.*)"]);
const isPublicRoute = createRouteMatcher([
  "/",
  "/sign-in(.*)",
  "/sign-up(.*)",
  "/sing-up(.*)",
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
    if (session.sessionClaims?.metadata?.rol !== "ADMIN") {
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

    if (
      sessionClaims?.metadata?.rol &&
      sessionClaims.metadata.rol !== "ADMIN"
    ) {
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
