const SECTION_BACK: Record<string, string> = {
  appeals: '/appeals',
  communities: '/communities',
}

export function sectionBackTarget(path: string): string | null {
  const match = path.match(/^\/([^/]+)\/[^/]+$/)
  const section = match?.[1]
  if (!section) return null
  return SECTION_BACK[section] ?? null
}
