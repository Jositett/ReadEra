import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'
import { ThemeProvider } from '@/components/ThemeProvider'
import { AuthProvider } from '@/lib/auth'
import Header from '@/components/Header'
import { ErrorSuppression } from '@/components/ErrorSuppression'

const inter = Inter({ subsets: ['latin'] })

export const metadata: Metadata = {
  title: 'ReadEra - Modern Reading Platform',
  description: 'A modern, scalable reading platform with real-time collaboration',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ErrorSuppression />
        <ThemeProvider>
          <AuthProvider>
            <div className="min-h-screen bg-background text-foreground transition-colors">
              <Header />
              <main>{children}</main>
            </div>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}