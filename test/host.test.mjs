import test from 'node:test'
import assert from 'node:assert/strict'
import os from 'node:os'
import { Readable } from 'node:stream'
import {
  apply,
  BRANCHES_PATH,
  CHANGES_PATH,
  createSessionResource,
  createSwitchHandler,
  createStatusResource,
  createWorktreeHandler,
  DIFF_PATH,
  STATUS_PATH,
  SWITCH_PATH,
  WORKTREE_PATH,
} from '../index.js'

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
    ['missing-dir', { id: 'missing-dir', cwd: os.tmpdir() + '/dsh-branch-status-missing-dir-' + process.pid + '-' + Date.now() }],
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
  assert.deepEqual([...routes.keys()], [STATUS_PATH, BRANCHES_PATH, CHANGES_PATH, DIFF_PATH, WORKTREE_PATH, SWITCH_PATH])
  const route = routes.get(STATUS_PATH)
  assert.equal(route.kind, 'exact')
  assert.equal(route.auth, undefined, 'the web server default (required auth) must stay in force')
  assert.equal(typeof route.resource, 'function')
  for (const path of [BRANCHES_PATH, CHANGES_PATH, DIFF_PATH]) {
    const auxiliary = routes.get(path)
    assert.equal(auxiliary.kind, 'exact')
    assert.equal(auxiliary.auth, undefined)
    assert.equal(typeof auxiliary.resource, 'function')
  }
  const worktreeRoute = routes.get(WORKTREE_PATH)
  assert.equal(worktreeRoute.kind, 'exact')
  assert.equal(worktreeRoute.auth, undefined)
  assert.equal(typeof worktreeRoute.handler, 'function')
  const switchRoute = routes.get(SWITCH_PATH)
  assert.equal(switchRoute.kind, 'exact')
  assert.equal(switchRoute.auth, undefined)
  assert.equal(typeof switchRoute.handler, 'function')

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

  const goneDirectory = await route.resource(request(`${STATUS_PATH}?sessionId=missing-dir`))
  assert.equal(goneDirectory.status, 409)
  assert.equal((await goneDirectory.json()).error.code, 'directory-missing')

  for (const dispose of disposers) dispose()
  assert.equal(routes.has(STATUS_PATH), false)
})

test('session resources resolve the Session directory and enforce the GET contract', async () => {
  const seen = []
  const resource = createSessionResource({
    resolveSession: (id) => {
      if (id === 's1') return { ok: true, cwd: 'C:\\work\\repo' }
      if (id === 'remote') return { ok: true, unsupported: { kind: 'unsupported', reason: 'remote-host' } }
      return { ok: false, code: 'session-not-found', message: 'Session is not live' }
    },
    read: async (cwd, url) => {
      seen.push(cwd)
      return { kind: 'branches', name: url.searchParams.get('name') }
    },
  })
  const ok = await resource(request(`${BRANCHES_PATH}?sessionId=s1&name=demo`))
  assert.equal(ok.status, 200)
  assert.deepEqual(await ok.json(), { ok: true, data: { kind: 'branches', name: 'demo' } })
  assert.deepEqual(seen, ['C:\\work\\repo'])

  const missing = await resource(request(`${BRANCHES_PATH}?sessionId=gone`))
  assert.equal(missing.status, 404)
  assert.equal((await missing.json()).error.code, 'session-not-found')

  const invalid = await resource(request(`${BRANCHES_PATH}?sessionId=..%2Fsecret`))
  assert.equal(invalid.status, 400)
  assert.equal((await invalid.json()).error.code, 'invalid-session')

  const post = await resource(request(`${BRANCHES_PATH}?sessionId=s1`, { method: 'POST' }))
  assert.equal(post.status, 405)
  assert.equal(post.headers.get('allow'), 'GET, HEAD')

  const remote = await resource(request(`${BRANCHES_PATH}?sessionId=remote`))
  assert.equal(remote.status, 200)
  assert.deepEqual(await remote.json(), { ok: true, data: { kind: 'unsupported', reason: 'remote-host' } })
  assert.equal(seen.length, 1)

  const failing = createSessionResource({
    resolveSession: () => ({ ok: true, cwd: 'C:\\work\\repo' }),
    read: async () => { throw new Error('boom') },
  })
  const failure = await failing(request(`${CHANGES_PATH}?sessionId=s1`))
  assert.equal(failure.status, 200)
  assert.deepEqual(await failure.json(), { ok: true, data: { kind: 'error', code: 'inspect-failed', message: 'boom' } })
})

/** @param {string} method HTTP method. @param {unknown} body JSON value or raw string. */
function httpRequest(method, body) {
  const payload = body === undefined ? [] : [Buffer.from(typeof body === 'string' ? body : JSON.stringify(body), 'utf8')]
  const req = Readable.from(payload)
  req.method = method
  return req
}

function httpResponse() {
  const state = { status: null, headers: null, body: null }
  return {
    state,
    res: {
      writeHead(status, headers) { state.status = status; state.headers = headers },
      end(data) { state.body = data === undefined || data === null ? null : JSON.parse(Buffer.from(data).toString('utf8')) },
    },
  }
}

async function callWorktree(handler, method, body) {
  const req = httpRequest(method, body)
  const { state, res } = httpResponse()
  await handler(req, res)
  return state
}

test('worktree handler validates requests and delegates to the DSH worktree service', async () => {
  const calls = []
  let outcome = 'ok'
  const agent = { id: 's1' }
  const worktrees = {
    create: async (who, request) => {
      calls.push({ who, request })
      if (outcome === 'exists') throw Object.assign(new Error('worktree branch already exists: feat'), { code: 'WORKTREE_ALREADY_EXISTS' })
      if (outcome === 'invalid') throw Object.assign(new Error('worktree name must be a relative Git branch name'), { code: 'WORKTREE_INVALID_ARGUMENT' })
      return {
        path: 'C:\\work\\repo\\.agents\\worktrees\\feat',
        branch: request.name ?? 'generated-name',
        baseCommit: '0123456789abcdef0123456789abcdef01234567',
        repositoryRoot: 'C:\\work\\repo',
      }
    },
  }
  const resolveSession = (id) => {
    if (id === 's1') return { ok: true, cwd: 'C:\\work\\repo' }
    if (id === 'remote') return { ok: true, unsupported: { kind: 'unsupported', reason: 'remote-host' } }
    return { ok: false, code: 'session-not-found', message: 'Session is not live' }
  }
  const handler = createWorktreeHandler({
    resolveSession,
    getAgent: (id) => (id === 's1' ? agent : undefined),
    getWorktrees: () => worktrees,
  })

  const get = await callWorktree(handler, 'GET')
  assert.equal(get.status, 405)
  assert.equal(get.headers.allow, 'POST')
  assert.equal(get.body.error.code, 'method-not-allowed')

  const malformed = await callWorktree(handler, 'POST', '{not json')
  assert.equal(malformed.status, 400)
  assert.equal(malformed.body.error.code, 'bad-request')

  const noSession = await callWorktree(handler, 'POST', {})
  assert.equal(noSession.status, 400)
  assert.equal(noSession.body.error.code, 'invalid-session')

  const badBase = await callWorktree(handler, 'POST', { sessionId: 's1', from: 'refs/tags/v1' })
  assert.equal(badBase.status, 400)
  assert.equal(badBase.body.error.code, 'invalid-base')
  const badBase2 = await callWorktree(handler, 'POST', { sessionId: 's1', from: 'HEAD' })
  assert.equal(badBase2.status, 400)

  const missing = await callWorktree(handler, 'POST', { sessionId: 'gone' })
  assert.equal(missing.status, 404)
  assert.equal(missing.body.error.code, 'session-not-found')

  const remote = await callWorktree(handler, 'POST', { sessionId: 'remote' })
  assert.equal(remote.status, 409)
  assert.equal(remote.body.error.code, 'unsupported')

  const noService = createWorktreeHandler({ resolveSession, getAgent: () => agent, getWorktrees: () => undefined })
  const unavailable = await callWorktree(noService, 'POST', { sessionId: 's1' })
  assert.equal(unavailable.status, 503)
  assert.equal(unavailable.body.error.code, 'worktree-unavailable')

  const noAgent = createWorktreeHandler({ resolveSession, getAgent: () => undefined, getWorktrees: () => worktrees })
  const notReady = await callWorktree(noAgent, 'POST', { sessionId: 's1' })
  assert.equal(notReady.status, 409)
  assert.equal(notReady.body.error.code, 'agent-unavailable')

  // HEAD: no from, no fetch, no name when left empty (the service generates one).
  const head = await callWorktree(handler, 'POST', { sessionId: 's1' })
  assert.equal(head.status, 200)
  assert.equal(head.body.ok, true)
  assert.equal(head.body.data.kind, 'created')
  assert.equal(head.body.data.branch, 'generated-name')
  assert.deepEqual(calls.at(-1), { who: agent, request: {} })

  // Local base: explicit ref and name, no fetch.
  const local = await callWorktree(handler, 'POST', { sessionId: 's1', from: 'refs/heads/main', name: 'feat/x' })
  assert.equal(local.status, 200)
  assert.deepEqual(calls.at(-1).request, { name: 'feat/x', from: 'refs/heads/main' })

  // Remote-tracking base: the service is asked to fetch only that branch.
  const remoteBase = await callWorktree(handler, 'POST', { sessionId: 's1', from: 'refs/remotes/origin/main', name: 'feat/remote' })
  assert.equal(remoteBase.status, 200)
  assert.deepEqual(calls.at(-1).request, { name: 'feat/remote', from: 'refs/remotes/origin/main', fetch: true })

  outcome = 'exists'
  const exists = await callWorktree(handler, 'POST', { sessionId: 's1', name: 'feat' })
  assert.equal(exists.status, 409)
  assert.equal(exists.body.ok, false)
  assert.equal(exists.body.error.code, 'WORKTREE_ALREADY_EXISTS')
  assert.match(exists.body.error.message, /already exists/)

  outcome = 'invalid'
  const invalid = await callWorktree(handler, 'POST', { sessionId: 's1', name: '../bad' })
  assert.equal(invalid.status, 400)
  assert.equal(invalid.body.error.code, 'WORKTREE_INVALID_ARGUMENT')
})

test('branch switch handler validates the ref and delegates to the checked switch operation', async () => {
  const calls = []
  let outcome = { kind: 'switched', branch: 'feature/x', ref: 'refs/heads/feature/x', tracking: false }
  const resolveSession = (id) => {
    if (id === 's1') return { ok: true, cwd: 'C:\\work\\repo' }
    if (id === 'remote') return { ok: true, unsupported: { kind: 'unsupported', reason: 'remote-host' } }
    return { ok: false, code: 'session-not-found', message: 'Session is not live' }
  }
  const handler = createSwitchHandler({
    resolveSession,
    performSwitch: async (cwd, ref) => {
      calls.push({ cwd, ref })
      return outcome
    },
  })
  const call = async (method, body) => {
    const req = httpRequest(method, body)
    const { state, res } = httpResponse()
    await handler(req, res)
    return state
  }

  const get = await call('GET')
  assert.equal(get.status, 405)
  assert.equal(get.headers.allow, 'POST')
  assert.equal(get.body.error.code, 'method-not-allowed')

  const malformed = await call('POST', '{bad')
  assert.equal(malformed.status, 400)
  assert.equal(malformed.body.error.code, 'bad-request')

  assert.equal((await call('POST', {})).status, 400)
  assert.equal((await call('POST', { sessionId: 's1', branch: 'feature/x' })).status, 400)
  assert.equal((await call('POST', { sessionId: 's1', branch: 'refs/heads/' })).status, 400)
  assert.equal((await call('POST', { sessionId: 's1', branch: 'refs/tags/v1' })).status, 400)
  assert.equal((await call('POST', { sessionId: 's1', branch: 'refs/heads/main --force' })).status, 400)
  assert.equal(calls.length, 0)

  const missing = await call('POST', { sessionId: 'gone', branch: 'refs/heads/main' })
  assert.equal(missing.status, 404)
  assert.equal(missing.body.error.code, 'session-not-found')

  const remote = await call('POST', { sessionId: 'remote', branch: 'refs/heads/main' })
  assert.equal(remote.status, 409)
  assert.equal(remote.body.error.code, 'unsupported')
  assert.equal(calls.length, 0)

  const local = await call('POST', { sessionId: 's1', branch: 'refs/heads/feature/x' })
  assert.equal(local.status, 200)
  assert.deepEqual(local.body, {
    ok: true,
    data: { kind: 'switched', branch: 'feature/x', ref: 'refs/heads/feature/x', tracking: false },
  })
  assert.deepEqual(calls.at(-1), { cwd: 'C:\\work\\repo', ref: 'refs/heads/feature/x' })

  outcome = { kind: 'switched', branch: 'remote-only', ref: 'refs/remotes/origin/remote-only', tracking: true }
  const remoteOnly = await call('POST', { sessionId: 's1', branch: 'refs/remotes/origin/remote-only' })
  assert.equal(remoteOnly.status, 200)
  assert.equal(remoteOnly.body.data.tracking, true)
  assert.equal(remoteOnly.body.data.branch, 'remote-only')
  assert.deepEqual(calls.at(-1), { cwd: 'C:\\work\\repo', ref: 'refs/remotes/origin/remote-only' })

  outcome = { kind: 'error', code: 'switch-failed', message: 'error: Your local changes to the following files would be overwritten by checkout:' }
  const failed = await call('POST', { sessionId: 's1', branch: 'refs/heads/other' })
  assert.equal(failed.status, 409)
  assert.equal(failed.body.ok, false)
  assert.equal(failed.body.error.code, 'switch-failed')
  assert.match(failed.body.error.message, /overwritten by checkout/)

  outcome = { kind: 'error', code: 'switch-branch-not-found', message: 'The selected local branch no longer exists' }
  assert.equal((await call('POST', { sessionId: 's1', branch: 'refs/heads/gone' })).status, 404)
  outcome = { kind: 'error', code: 'switch-invalid-branch', message: 'Invalid branch name' }
  assert.equal((await call('POST', { sessionId: 's1', branch: 'refs/heads/-bad' })).status, 400)
  outcome = { kind: 'error', code: 'switch-local-exists', message: 'A local branch already exists' }
  const exists = await call('POST', { sessionId: 's1', branch: 'refs/remotes/origin/main' })
  assert.equal(exists.status, 409)
  assert.equal(exists.body.error.code, 'switch-local-exists')
})
