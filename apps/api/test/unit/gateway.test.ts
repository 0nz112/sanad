import { expect, test } from 'vitest'
import { targetPort } from '../../src/gateway.ts'

const site = { staffHost: 'staff.example', admin: 1, dashboard: 2, pos: 3, storefront: 4 }
test.each([
  ['staff.example', '/', 2], ['staff.example', '/login', 2], ['STAFF.example', '/pos', 3], ['staff.example', '/pos/login', 3], ['staff.example', '/pos?x=1', 3], ['staff.example', '/admin/_next/static/a.js', 1],
  // a name that only starts the same is not the till, and staff pages never open under a shop's address
  ['staff.example', '/positions', 2], ['shop.example', '/admin', 4], ['shop.example', '/pos', 4], [undefined, '/admin', 4], ['staff.example.evil', '/admin', 4],
])('%s%s goes to app %i', (host, url, port) => { expect(targetPort(site, host, url)).toBe(port) })
