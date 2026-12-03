import type { Metadata } from 'next'
import { Toaster } from '@yusufceng1z/ding-react'
import './globals.css'

export const metadata: Metadata = {
  title: 'Greenroom',
  description:
    'Plan a week of social content, check it against every channel’s real rules, get it approved, and land it in Buffer.',
  icons: { icon: '/icon.svg' },
}

// Set the theme before paint: the landing page opens in Paper unless a theme is saved; app routes default to Stage.
const themeScript = `(function(){try{var s=localStorage.getItem('gr-theme');var t=s||(location.pathname==='/'?'paper':'stage');document.documentElement.setAttribute('data-theme',t)}catch(e){}})()`

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="stage" suppressHydrationWarning>
      <head>
        {/* The page owns its scheme now, so native controls (scrollbars, date
            pickers, autofill) follow `color-scheme` on the active palette. */}
        <meta name="color-scheme" content="light dark" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700&family=Newsreader:opsz,wght@6..72,400;6..72,500&display=swap"
          rel="stylesheet"
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        {children}
        {/* ding's own light/dark palette is overridden by the `.tst-viewport`
            token bindings in globals.css, so a toast always wears the active
            Gestalt palette rather than the OS preference. */}
        <Toaster position="bottom-center" theme="system" />
      </body>
    </html>
  )
}
