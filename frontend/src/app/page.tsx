import Header from '@/components/Header';
import Link from 'next/link';

export default function Home() {
  return (
    <>
      <Header />
      <main className="flex min-h-screen flex-col items-center justify-center p-24">
        <div className="z-10 max-w-5xl w-full items-center justify-between font-mono text-sm">
          <h1 className="text-4xl font-bold text-center mb-8">
            Welcome to ReadEra
          </h1>
          <p className="text-center text-lg mb-8">
            A modern, scalable reading platform with real-time collaboration
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-12">
            <div className="p-6 border rounded-lg">
              <h2 className="text-xl font-semibold mb-2">📚 Content Library</h2>
              <p>Access your reading materials in multiple formats</p>
            </div>
            
            <div className="p-6 border rounded-lg">
              <h2 className="text-xl font-semibold mb-2">📊 Progress Tracking</h2>
              <p>Track your reading progress across all devices</p>
            </div>
            
            <div className="p-6 border rounded-lg">
              <h2 className="text-xl font-semibold mb-2">🖍️ Highlights</h2>
              <p>Highlight and annotate important passages</p>
            </div>
          </div>
          
          <div className="flex justify-center mt-12 space-x-4">
            <Link href="/register" className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
              Get Started
            </Link>
            <Link href="/login" className="px-6 py-3 border border-gray-300 rounded-lg hover:bg-gray-50">
              Sign In
            </Link>
          </div>
        </div>
      </main>
    </>
  )
}