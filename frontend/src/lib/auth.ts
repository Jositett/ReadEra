import { NextAuthOptions } from 'next-auth';
import GoogleProvider from 'next-auth/providers/google';
import GitHubProvider from 'next-auth/providers/github';
import CredentialsProvider from 'next-auth/providers/credentials';
import { apiClient } from './api';

export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
    GitHubProvider({
      clientId: process.env.GITHUB_CLIENT_ID!,
      clientSecret: process.env.GITHUB_CLIENT_SECRET!,
    }),
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          return null;
        }

        try {
          const response = await apiClient.login({
            email: credentials.email,
            password: credentials.password,
          });

          if (response.user) {
            return {
              id: response.user.id,
              email: response.user.email,
              name: response.user.username,
              image: response.user.avatar,
              accessToken: response.accessToken,
              refreshToken: response.refreshToken,
            };
          }
        } catch (error) {
          console.error('Login error:', error);
        }

        return null;
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === 'google' || account?.provider === 'github') {
        try {
          // Send OAuth data to our backend
          const response = await apiClient.oauthLogin({
            email: user.email!,
            name: user.name || undefined,
            image: user.image || undefined,
            provider: account.provider,
          });

          // Store tokens in user object for session
          user.accessToken = response.accessToken;
          user.refreshToken = response.refreshToken;
          user.id = response.user.id;

          return true;
        } catch (error) {
          console.error('OAuth login error:', error);
          return false;
        }
      }

      return true;
    },
    async jwt({ token, user, account }) {
      // Initial sign in
      if (user) {
        token.accessToken = user.accessToken;
        token.refreshToken = user.refreshToken;
        token.id = user.id;
      }

      // Check if token needs refresh (expires in 1 hour by default)
      const now = Date.now();
      const tokenExpiry = (token.exp as number) * 1000;
      
      if (now < tokenExpiry - 60000) { // Refresh 1 minute before expiry
        return token;
      }

      // Token needs refresh
      try {
        if (token.refreshToken) {
          const response = await apiClient.refreshAuthToken();
          token.accessToken = response.accessToken;
        }
      } catch (error) {
        console.error('Token refresh error:', error);
        // Return token as is, let the session handle the error
      }

      return token;
    },
    async session({ session, token }) {
      if (token && session.user) {
        (session.user as any).id = token.id as string;
        session.accessToken = token.accessToken as string;
        session.refreshToken = token.refreshToken as string;
      }

      return session;
    },
  },
  pages: {
    signIn: '/auth/signin',
    error: '/auth/error',
  },
  session: {
    strategy: 'jwt',
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },
  secret: process.env.NEXTAUTH_SECRET,
};

// Extend the built-in session types
declare module 'next-auth' {
  interface Session {
    accessToken?: string;
    refreshToken?: string;
  }

  interface User {
    id: string;
    accessToken?: string;
    refreshToken?: string;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    accessToken?: string;
    refreshToken?: string;
    id?: string;
  }
}