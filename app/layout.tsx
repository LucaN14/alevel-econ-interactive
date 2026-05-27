import type { Metadata } from 'next'
import './globals.css'
import Sidebar from '@/components/layout/Sidebar'
import ReadingProgress from '@/components/layout/ReadingProgress'

export const metadata: Metadata = {
  title: 'A Level Economics — Interactive Textbook',
  description: 'Interactive A Level Economics textbook with live graphs and exercises.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ReadingProgress />
        <div style={{ display: 'flex', minHeight: '100vh' }}>
          <Sidebar />
          <main style={{ flex: 1, minWidth: 0 }}>
            {children}
          </main>
        </div>
      </body>
    </html>
  )
}
