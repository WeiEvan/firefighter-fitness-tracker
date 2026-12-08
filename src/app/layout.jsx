import AppShell from '../components/AppShell.jsx'
import '../styles.css'

export const metadata = {
  title: 'Firefighter Fitness Tracker',
  description: 'Log firefighter-candidate fitness results, set personal targets and see what to train next.',
  applicationName: 'Firefighter Fitness Tracker',
  icons: {
    icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }, { url: '/icon-192.png', sizes: '192x192', type: 'image/png' }],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
  // iPhone "Add to Home Screen": open full-screen with the app's own name.
  appleWebApp: { capable: true, title: 'FF Fitness', statusBarStyle: 'black-translucent' },
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#1f2328',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  )
}
