export function residentBackTarget(path: string): string | null {
  if (path === '/appeals/new' || /^\/appeals\/[^/]+$/.test(path)) return '/'
  return null
}
