import { describe, expect, it } from 'vitest'
import { spaDocumentBypass, WEB_API_PROXY_PREFIXES } from '../../../vite.api-prefixes'

describe('admin API proxy prefixes', () => {
  it('proxies authentication requests', () => {
    expect(WEB_API_PROXY_PREFIXES).toEqual(['/auth', '/health', '/staff', '/communities', '/appeals'])
  })

  it('serves the cabinet for an address-bar load and still proxies API calls', () => {
    expect(spaDocumentBypass('GET', 'text/html,application/xhtml+xml')).toBe('/index.html')
    expect(spaDocumentBypass('GET', '*/*')).toBeUndefined()
    expect(spaDocumentBypass('POST', 'text/html')).toBeUndefined()
  })
})
