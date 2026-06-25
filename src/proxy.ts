import { NextRequest, NextResponse } from 'next/server'

export function proxy(request: NextRequest) {
  const hostname = request.headers.get('host') ?? ''
  const host = hostname.split(':')[0]

  const url = request.nextUrl.clone()

  // Rewrite maker requests to /store route group
  if (host !== 'craftcatalog.studio' && !url.pathname.startsWith('/store')) {
    url.pathname = `/store${url.pathname}`
  }

  const response = NextResponse.rewrite(url)
  response.headers.set('x-host', host)
  return response
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|assets).*)'],
}
