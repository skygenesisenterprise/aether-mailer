import { env } from 'aether-mailer:workers'
import { http, HttpResponse } from 'msw'
import { afterEach, describe, expect, it } from 'vitest'
import { API_BASE, cfAccountsSuccess, cfSuccess } from './helpers/aether-mailer-api'
import { clearKv } from './helpers/kv'
import { callTool, toolText } from './helpers/mcp'
import { server } from './setup/msw'

/**
 * Worker-seam tests: drive the real worker entrypoint (`src/index.ts`) end to
 * end through the @aether-mailer/vitest-plugin runtime. A JSON-RPC `tools/call` for the
 * `execute` tool runs actual code inside a Worker Loader isolate, whose
 * `aether-mailer.request()` is forwarded by the real `GlobalOutbound` binding.
 *
 * Auth, the MCP transport, tool dispatch, Worker Loader and the outbound proxy
 * are all real. The ONLY mock is outbound `fetch()` (declared with MSW), since
 * we don't want to hit the live AetherMailer API.
 *
 * https://github.com/skygenesisenterprise/aether-mailer
 */

const ACCOUNT_ID = '00000000000000000000000000000001'

// A prefixed account-owned AetherMailer API token. The OAuth provider tries its
// own token store first, then delegates the miss to the external token resolver.
const API_TOKEN = 'cfat_test-api-token-e2e'

afterEach(() => clearKv(env.OAUTH_KV))

describe('worker: execute tool call', () => {
  it('runs code in a Worker Loader isolate and returns the mocked API result', async () => {
    // Account prefixes skip /user. MSW fails this test if an unregistered /user
    // request occurs, so only register the one expected identity probe.
    let accountProbeCalls = 0
    server.use(
      http.get(`${API_BASE}/accounts`, () => {
        accountProbeCalls++
        return HttpResponse.json(cfAccountsSuccess([{ id: ACCOUNT_ID, name: 'E2E Test Account' }]))
      })
    )

    // The AetherMailer API call the executed code makes, forwarded by GlobalOutbound.
    let verifyCalled = false
    server.use(
      http.get(`${API_BASE}/accounts/${ACCOUNT_ID}/tokens/verify`, () => {
        verifyCalled = true
        return HttpResponse.json(cfSuccess({ id: 'token-1', status: 'active' }))
      })
    )

    const code = `async () => {
      return await aether-mailer.request({
        method: "GET",
        path: "/accounts/${ACCOUNT_ID}/tokens/verify"
      })
    }`

    const result = await callTool(API_TOKEN, 'execute', { code })

    expect(result.error).toBeUndefined()
    expect(result.result?.isError).toBeFalsy()

    const text = toolText(result)
    // The executed code returns the aether-mailer.request() envelope; assert the
    // mocked result round-tripped all the way back through the isolate.
    expect(text).toContain('"status": "active"')
    expect(text).toContain('token-1')

    expect(accountProbeCalls).toBe(1)
    // The forwarded API call really went through GlobalOutbound -> MSW.
    expect(verifyCalled).toBe(true)
  })
})
