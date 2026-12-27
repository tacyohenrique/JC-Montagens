import { NextResponse } from 'next/server'
import { auth } from '@/lib/auth'

// As rotas de API conferem a sessão com exigirAdmin
export const proxy = auth((req) => {
  if (!req.auth && !req.nextUrl.pathname.startsWith('/admin/login')) {
    return NextResponse.redirect(new URL('/admin/login', req.nextUrl))
  }
})

export const config = {
  matcher: ['/admin/:path*'],
}
