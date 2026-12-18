import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import { apply, createStatusResource, STATUS_PATH } from '../index.js'

const GIT_DATA = {
  kind: 'git', repoRoot: 'C:\\work\\repo', repoName: 'repo', isWorktree: false,
  branch: 'main', head: '0123456789abcdef0123456789abcdef01234567', shortHead: '0123456',
  detached: false, upstream: null, ahead: 0, behind: 0, staged: 0, unstaged: 0,
  conflicted: 0, untracked: 0, changed: 0,
}

function request(url = `${STATUS_PATH}?sessionId=s1`, init = undefined) {
  return new Request(`http://localhost${url}`, init)
}

function deferred() {
  let resolve
  let reject
  const promise = new Promise((res, rej) => { resolve = res; reject = rej })
  return { promise, resolve, reject }
}

test('GET returns the Host payload and reuses the short cache unless fresh=1', async () => {
  let calls = 0
  let clock = 1000
  const resource = createStatusResource({
    resolveSession: (id) => (id === 's1' ? { ok: true, cwd: 'C:\\work\\repo' } : { ok: false, code: 'session-not-found', message: 'Session is not live' }),
    inspect: async () => { calls += 1; return GIT_DATA },
    cacheTtlMs: 1500,
    now: () => clock,
  })
  const first = await resource(request())
  assert.equal(first.status, 200)
  assert.match(first.headers.get('content-type') ?? '', /^application\/json/)
  assert.equal(first.headers.get('cache-control'), 'no-store')
  assert.deepEqual(await first.json(), { ok: true, data: GIT_DATA })
  assert.equal(calls, 1)

  // Inside the TTL: no second Git process.
  clock += 500
  const cached = await resource(request())
  assert.deepEqual(await cached.json(), { ok: true, data: GIT_DATA })
  assert.equal(calls, 1)

  // Explicit refresh bypasses the cache even inside the TTL.
  const fresh = await resource(request(`${STATUS_PATH}?sessionId=s1&fresh=1`))
  assert.equal(fresh.status, 200)
  assert.equal(calls, 2)

  // After the TTL a normal read runs Git again.
  clock += 2000
  const expired = await resource(request())
  assert.equal(expired.status, 200)
  assert.equal(calls, 3)
})

test('only GET and HEAD reach the status reader; other methods are refused', async () => {
  let calls = 0
  const resource = createStatusResource({
    resolveSession: () => ({ ok: true, cwd: 'C:\\work\\repo' }),
    inspect: async () => { calls += 1; return GIT_DATA },
  })
  for (const method of ['POST', 'PUT', 'DELETE', 'PATCH']) {
    const response = await resource(request(undefined, { method }))
    assert.equal(response.status, 405)
    assert.equal(response.headers.get('allow'), 'GET, HEAD')
    assert.equal((await response.json()).error.code, 'method-not-allowed')
  }
  const head = await resource(request(undefined, { method: 'HEAD' }))
  assert.equal(head.status, 200)
  assert.equal(calls, 1)
})

test('invalid session ids and unknown routes are rejected before any inspection', async () => {
  let calls = 0
  const resource = createStatusResource({
    resolveSession: () => ({ ok: true, cwd: 'C:\\work\\repo' }),
    inspect: async () => { calls += 1; return GIT_DATA },
  })
  assert.equal((await resource(request(`${STATUS_PATH}?sessionId=..%2Fsecret`))).status, 400)
  assert.equal((await resource(request(`${STATUS_PATH}?sessionId=`))).status, 400)
  assert.equal((await resource(request(`${STATUS_PATH}?sessionId=${'a'.repeat(201)}`))).status, 400)
  const unknown = await resource(request('/dsh-branch-status/other?sessionId=s1'))
  assert.equal(unknown.status, 404)
  assert.equal((await unknown.json()).error.code, 'not-found')
  assert.equal(calls, 0)
})

test('missing Sessions answer 404 and remote-host Sessions answer an unsupported marker', async () => {
  const resource = createStatusResource({
    resolveSession: (id) => {
      if (id === 'gone') return { ok: false, code: 'session-not-found', message: 'Session is not live' }
      if (id === 'remote') return { ok: true, unsupported: { kind: 'unsupported', reason: 'remote-host' } }
      return { ok: true, cwd: 'C:\\work\\repo' }
    },
    inspect: async () => GIT_DATA,
  })
  const gone = await resource(request(`${STATUS_PATH}?sessionId=gone`))
  assert.equal(gone.status, 404)
  assert.deepEqual(await gone.json(), { ok: false, error: { code: 'session-not-found', message: 'Session is not live' } })

  const remote = await resource(request(`${STATUS_PATH}?sessionId=remote`))
  assert.equal(remote.status, 200)
  assert.deepEqual(await remote.json(), { ok: true, data: { kind: 'unsupported', reason: 'remote-host' } })
})

test('a throwing inspector becomes an error payload, not an HTTP 500', async () => {
  const resource = createStatusResource({
    resolveSession: () => ({ ok: true, cwd: 'C:\\work\\repo' }),
    inspect: async () => { throw new Error('boom') },
  })
  const response = await resource(request())
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), { ok: true, data: { kind: 'error', code: 'inspect-failed', message: 'boom' } })
})

test('concurrent reads of the same directory share one inspection', async () => {
  const gate = deferred()
  let calls = 0
  const resource = createStatusResource({
    resolveSession: () => ({ ok: true, cwd: 'C:\\work\\repo' }),
    inspect: async () => { calls += 1; return gate.promise },
  })
  const a = resource(request())
  const b = resource(request(`${STATUS_PATH}?sessionId=s1&fresh=1`))
  // Let both calls reach the shared in-flight entry.
  await new Promise(resolve => setImmediate(resolve))
  gate.resolve(GIT_DATA)
  const [ra, rb] = await Promise.all([a, b])
  assert.equal((await ra.json()).ok, true)
  assert.equal((await rb.json()).ok, true)
  assert.equal(calls, 1)
})

test('the Host plugin wires the exact authenticated-by-default route and removes it on dispose', async () => {
  const sessions = new Map([
    ['s1', { id: 's1', cwd: os.tmpdir() }],
    ['remote', { id: 'remote', cwd: '/remote/project', remote: true }],
  ])
  const routes = new Map()
  const disposers = []
  let injectedDeps
  const ctx = {
    sessions: { get: id => sessions.get(id) },
    workingDirectory: {
      get: session => session.cwd,
      host: session => (session.remote === true ? { id: 'ssh', cwd: session.cwd } : undefined),
    },
    inject(deps, callback) {
      injectedDeps = deps
      callback({
        effect(fn) {
          const dispose = fn()
          if (typeof dispose === 'function') disposers.push(dispose)
        },
        webServer: {
          register(route) {
            routes.set(route.path, route)
            return () => routes.delete(route.path)
          },
        },
      })
    },
  }
  apply(ctx, { gitCommand: 'definitely-no-such-git-executable-8e2a', timeoutMs: 500, cacheTtlMs: 10 })
  assert.deepEqual(injectedDeps, ['webServer'])
  assert.deepEqual([...routes.keys()], [STATUS_PATH])
  const route = routes.get(STATUS_PATH)
  assert.equal(route.kind, 'exact')
  assert.equal(route.auth, undefined, 'the web server default (required auth) must stay in force')
  assert.equal(typeof route.resource, 'function')

  const local = await route.resource(request())
  assert.equal(local.status, 200)
  const localPayload = await local.json()
  assert.equal(localPayload.ok, true)
  assert.equal(localPayload.data.kind, 'error')
  assert.equal(localPayload.data.code, 'git-unavailable')

  const remote = await route.resource(request(`${STATUS_PATH}?sessionId=remote`))
  assert.deepEqual((await remote.json()).data, { kind: 'unsupported', reason: 'remote-host' })

  const missing = await route.resource(request(`${STATUS_PATH}?sessionId=not-live`))
  assert.equal(missing.status, 404)
  assert.equal((await missing.json()).error.code, 'session-not-found')

  for (const dispose of disposers) dispose()
  assert.equal(routes.has(STATUS_PATH), false)
})
