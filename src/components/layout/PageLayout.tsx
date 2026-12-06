import type { ReactNode } from 'react'
import { Header } from '@/components/navigation/Header'
import { Footer } from '@/components/navigation/Footer'

interface PageLayoutProps {
  children: ReactNode
}

export function PageLayout({ children }: PageLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col w-full max-w-full overflow-x-clip">
      <Header />
      {/* main-content anchor for skip-link */}
      <main
        id="main-content"
        className="flex-1 w-full max-w-full overflow-x-clip pb-8 lg:pb-0"
        tabIndex={-1}
        style={{ outline: 'none' }}
      >
        {children}
      </main>
      <Footer />
    </div>
  )
}

