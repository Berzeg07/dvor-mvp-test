export const WEB_API_PROXY_PREFIXES = ['/auth', '/health', '/staff', '/communities', '/appeals'] as const

/** Browser address-bar loads ask for HTML. Those stay in the SPA so the router can redirect. */
export function spaDocumentBypass(method: string | undefined, accept: string | undefined): string | undefined {
  if ((method ?? 'GET').toUpperCase() !== 'GET') return undefined
  if (!(accept ?? '').includes('text/html')) return undefined
  return '/index.html'
}
