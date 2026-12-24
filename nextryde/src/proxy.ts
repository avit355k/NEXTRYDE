
import { auth } from "@/auth";
import { NextRequest, NextResponse } from "next/server";

const PUBLIC_ROUTES = ["/", "/booking", "/about-us", "/services", "/contact"];
const PUBLIC_APIS = ["/api/auth"];



export async function proxy(req: NextRequest) {
    const { pathname } = req.nextUrl;

    console.log(pathname);

    const isPublicRoute = PUBLIC_ROUTES.some(
        (route) => pathname === route || (route !== "/" && pathname.startsWith(`${route}/`))
    );

    // Public pages
    if (isPublicRoute) {
        return NextResponse.next();
    }

    // Public APIs
    if (
        PUBLIC_APIS.some(
            (route) => pathname === route || pathname.startsWith(`${route}/`)
        )
    ) {
        return NextResponse.next();
    }

    const session = await auth();

    // Not authenticated
    if (!session) {
        // For API requests, return JSON instead of redirecting
        if (pathname.startsWith("/api/")) {
            return NextResponse.json(
                { message: "Unauthorized" },
                { status: 401 }
            );
        }

        return NextResponse.redirect(new URL("/", req.url));
    }

    const role = session.user?.role;

    // Admin routes
    if (pathname.startsWith("/admin")) {
        if (role !== "admin") {
            return NextResponse.redirect(new URL("/", req.url));
        }
    }

    // Partner routes
    if (pathname.startsWith("/partner")) {
        if (pathname.startsWith("/partner/onboarding")) {
            return NextResponse.next();
        }
        if (role !== "partner") {
            return NextResponse.redirect(new URL("/", req.url));
        }
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|ico)$).*)",
    ],
};

