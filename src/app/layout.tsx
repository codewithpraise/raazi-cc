import type { ReactNode } from 'react'

// Root app layout — minimal wrapper needed for Next.js App Router
// The actual html/body/fonts/locale setup is in [locale]/layout.tsx
export default function RootLayout({ children }: { children: ReactNode }) {
  return children
}
