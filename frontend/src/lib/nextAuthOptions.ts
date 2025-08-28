import type { NextAuthOptions } from 'next-auth'

// Minimal NextAuth options placeholder used by the auth route.
// This file is server-safe and kept intentionally small so the route can import it
// during build. You should replace providers and callbacks with your real config.
export const authOptions: NextAuthOptions = {
  providers: [],
  session: { strategy: 'jwt' },
  pages: {},
}

export default authOptions
