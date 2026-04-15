import { NextResponse } from 'next/server'

// Protected routes that require authentication
const protectedRoutes = ['/dashboard', '/settings', '/analytics']

export function middleware(request) {
  const { pathname } = request.nextUrl

  // Check if the route is protected
  const isProtectedRoute = protectedRoutes.some(route => pathname.startsWith(route))

  if (isProtectedRoute) {
    // TODO: Implement Supabase session check
    // 1. Extract session from cookies or auth header
    // 2. Verify session with Supabase
    // 3. If no valid session, redirect to /login
    // 4. If valid, continue to protected route

    // Temporary: Redirect to login (remove once auth logic is implemented)
    return NextResponse.redirect(new URL('/login', request.url))
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
}
