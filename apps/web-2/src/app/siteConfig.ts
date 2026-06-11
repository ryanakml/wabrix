function workspaceSignInUrl() {
  const dashboardOrigin = process.env.NEXT_PUBLIC_WEB3_URL?.trim();
  if (!dashboardOrigin) return '/auth/sign-in';
  try {
    const url = new URL('/auth/sign-in', dashboardOrigin);
    if ((url.protocol === 'https:' || url.protocol === 'http:') && !url.username && !url.password) return url.href;
  } catch {
    // Keep the existing sign-in route available if the Web3 origin is misconfigured.
  }
  return '/auth/sign-in';
}

export const siteConfig = {
  name: 'Wabrix',
  url: 'https://wabrix.nylo.me',
  description:
    'Wabrix is a personal portfolio project and live demo of a WhatsApp-first AI customer communication platform.',
  ogImage: '/images/wabrix_cta_landscape.png',
  demoVideo: {
    url:
      process.env.NEXT_PUBLIC_DEMO_VIDEO_URL ||
      'https://wabrix-media.wabrix-ingress-staging.workers.dev/wabrix-demo.mp4',
    poster: '/images/wabrix_cta_landscape.png',
    duration: '0:45',
  },
  baseLinks: {
    home: '/',
    workspaceSignIn: workspaceSignInUrl(),
    docs: '/docs',
    setup: '/docs/setup',
    pricing: '/pricing',
    security: '/security',
    privacy: '/privacy-policy',
    terms: '/terms-of-service',
    about: '/about'
  },
  repositories: {
    current: 'https://github.com/ryanakml/wabrix',
    rearchitecture: 'https://flowdesk.nylo.me/',
    flowdesk: 'https://flowdesk.nylo.me/'
  }
} as const;

