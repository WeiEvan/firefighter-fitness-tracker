// Web app manifest: lets phones install the site as an app ("Add to Home Screen").
export default function manifest() {
  return {
    name: 'Firefighter Fitness Tracker',
    short_name: 'FF Fitness',
    description: 'Log firefighter-candidate fitness results, set personal targets and see what to train next.',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#141211',
    theme_color: '#1f2328',
    categories: ['health', 'fitness', 'sports'],
    icons: [
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
    shortcuts: [
      { name: 'Log a result', short_name: 'Log', url: '/log', icons: [{ src: '/icon-192.png', sizes: '192x192' }] },
      { name: 'History', url: '/history', icons: [{ src: '/icon-192.png', sizes: '192x192' }] },
    ],
  }
}
