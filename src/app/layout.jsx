import AppShell from '../components/AppShell.jsx'
import '../styles.css'

export const metadata = {
  title: 'Firefighter Fitness Tracker',
  description: 'Log firefighter-candidate fitness results, set personal targets and see what to train next.',
  icons: { icon: '/favicon.svg' },
}

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#b3261e',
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
