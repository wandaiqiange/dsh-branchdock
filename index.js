/**
 * dsh-branch-status — Host half.
 *
 * Read-only JSON endpoints for the New Session badge: checkout status, branch
 * list, working-tree change list, and one changed file's diff. A POST endpoint
 * asks the DSH worktree service to create a branch/worktree and enter it.
 *
 * Every endpoint uses the web server's default authentication (`required`).
 * The browser supplies only a DSH Session id, never a filesystem path. Git
 * runs in that Session's committed working directory; the only write is the
 * worktree creation explicitly requested by the user through DSH's own
 * `worktrees` service (which owns the Git worktree registration).
 */
import {
  DEFAULT_GIT_COMMAND,
  DEFAULT_TIMEOUT_MS,
  inspectGitStatus,
  listBranches,
  readFileDiff,
  readWorkingTreeChanges,
  safeMessage,
  switchBranch,
} from './git.js'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const name = 'dsh-branch-status'

/** Session storage and the committed working directory of each Session. */
export const inject = ['sessions', 'workingDirectory']

/** Exact paths registered on the DSH web server. */
export const STATUS_PATH = '/dsh-branch-status/status'
export const BRANCHES_PATH = '/dsh-branch-status/branches'
export const CHANGES_PATH = '/dsh-branch-status/changes'
export const DIFF_PATH = '/dsh-branch-status/diff'
export const WORKTREE_PATH = '/dsh-branch-status/worktree'
export const SWITCH_PATH = '/dsh-branch-status/switch'

const DEFAULT_CACHE_TTL_MS = 1500
const MAX_CACHE_ENTRIES = 200
const MAX_BODY_BYTES = 16 * 1024
const SESSION_ID = /^[A-Za-z0-9][A-Za-z0-9._:-]{0,199}$/

/**
 * @param {unknown} value Configured number.
 * @param {number} fallback Value used when it is not a positive finite number.
 * @returns {number} A positive number.
 */
function positive(value, fallback) {
  const number = Number(value)
  return Number.isFinite(number) && number > 0 ? number : fallback
}

/**
 * @param {unknown} body JSON-serializable payload.
 * @param {number} status HTTP status code.
 * @returns {Response} JSON response without caching.
 */
function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  })
}

/**
 * Build the web resource that reports a Session's checkout.
 *
 * Dependencies are injectable so the HTTP contract can be tested without a
 * running Harness.
 *
 * @param {{
 *   resolveSession: (sessionId: string) => ({ ok: true, cwd: string } | { ok: true, unsupported: object } | { ok: false, code: string, message: string }),
 *   inspect?: (cwd: string) => Promise<object>,
 *   cacheTtlMs?: number,
 *   now?: () => number,
 * }} dependencies Session directory lookup and Git inspection.
 * @returns {(request: Request) => Promise<Response>} Web resource.
 */
export function createStatusResource(dependencies) {
  const inspect = typeof dependencies.inspect === 'function' ? dependencies.inspect : (cwd) => inspectGitStatus(cwd, {})
  const cacheTtlMs = positive(dependencies.cacheTtlMs, DEFAULT_CACHE_TTL_MS)
  const now = typeof dependencies.now === 'function' ? dependencies.now : Date.now
  /** @type {Map<string, { cwd: string, at: number, value: object }>} */
  const cache = new Map()
  /** @type {Map<string, { cwd: string, promise: Promise<object> }>} */
  const inflight = new Map()

  /**
   * @param {string} sessionId Session id.
   * @param {boolean} fresh Skip the short cache.
   * @returns {Promise<{ ok: true, value: object } | { ok: false, code: string, message: string }>} Business outcome.
   */
  async function readStatus(sessionId, fresh) {
    const resolved = dependencies.resolveSession(sessionId)
    if (!resolved.ok) {
      cache.delete(sessionId)
      return resolved
    }
    if (resolved.unsupported !== undefined) return { ok: true, value: resolved.unsupported }
    const cwd = resolved.cwd
    const at = now()
    const hit = cache.get(sessionId)
    if (!fresh && hit !== undefined && hit.cwd === cwd && at - hit.at < cacheTtlMs) {
      return { ok: true, value: hit.value }
    }
    const running = inflight.get(sessionId)
    if (running !== undefined && running.cwd === cwd) {
      return { ok: true, value: await running.promise }
    }
    const promise = Promise.resolve()
      .then(() => inspect(cwd))
      .then(
        (value) => {
          cache.delete(sessionId)
          cache.set(sessionId, { cwd, at: now(), value })
          if (cache.size > MAX_CACHE_ENTRIES) {
            const oldest = cache.keys().next().value
            if (oldest !== undefined) cache.delete(oldest)
          }
          return value
        },
        (error) => ({ kind: 'error', code: 'inspect-failed', message: safeMessage(error) }),
      )
    const entry = { cwd, promise }
    inflight.set(sessionId, entry)
    try {
      return { ok: true, value: await promise }
    } finally {
      if (inflight.get(sessionId) === entry) inflight.delete(sessionId)
    }
  }

  const resource = async function branchStatusResource(request) {
    const method = String(request?.method ?? 'GET').toUpperCase()
    if (method !== 'GET' && method !== 'HEAD') {
      const response = json({ ok: false, error: { code: 'method-not-allowed', message: 'Use GET' } }, 405)
      response.headers.set('allow', 'GET, HEAD')
      return response
    }
    let url
    try {
      url = new URL(request.url, 'http://localhost')
    } catch {
      return json({ ok: false, error: { code: 'bad-request', message: 'Malformed request URL' } }, 400)
    }
    if (url.pathname !== STATUS_PATH) {
      return json({ ok: false, error: { code: 'not-found', message: 'Unknown endpoint' } }, 404)
    }
    const sessionId = url.searchParams.get('sessionId') ?? ''
    if (!SESSION_ID.test(sessionId)) {
      return json({ ok: false, error: { code: 'invalid-session', message: 'A valid sessionId is required' } }, 400)
    }
    const fresh = url.searchParams.get('fresh') === '1'
    try {
      const outcome = await readStatus(sessionId, fresh)
      if (!outcome.ok) {
        const status = outcome.code === 'session-not-found' ? 404 : 409
        return json({ ok: false, error: { code: outcome.code, message: outcome.message } }, status)
      }
      return json({ ok: true, data: outcome.value }, 200)
    } catch (error) {
      return json({ ok: false, error: { code: 'internal', message: safeMessage(error) } }, 500)
    }
  }
  return resource
}

/**
 * Build a GET resource that resolves a Session id to its directory, then lets
 * a reader answer from that directory. Used for branches, changes and diff.
 *
 * @param {{
 *   resolveSession: (sessionId: string) => ({ ok: true, cwd: string } | { ok: true, unsupported: object } | { ok: false, code: string, message: string }),
 *   read: (cwd: string, url: URL) => Promise<object>,
 * }} dependencies Directory lookup and the read operation.
 * @returns {(request: Request) => Promise<Response>} Web resource.
 */
export function createSessionResource(dependencies) {
  return async function sessionResource(request) {
    const method = String(request?.method ?? 'GET').toUpperCase()
    if (method !== 'GET' && method !== 'HEAD') {
      const response = json({ ok: false, error: { code: 'method-not-allowed', message: 'Use GET' } }, 405)
      response.headers.set('allow', 'GET, HEAD')
      return response
    }
    let url
    try {
      url = new URL(request.url, 'http://localhost')
    } catch {
      return json({ ok: false, error: { code: 'bad-request', message: 'Malformed request URL' } }, 400)
    }
    const sessionId = url.searchParams.get('sessionId') ?? ''
    if (!SESSION_ID.test(sessionId)) {
      return json({ ok: false, error: { code: 'invalid-session', message: 'A valid sessionId is required' } }, 400)
    }
    let resolved
    try {
      resolved = dependencies.resolveSession(sessionId)
    } catch (error) {
      return json({ ok: false, error: { code: 'internal', message: safeMessage(error) } }, 500)
    }
    if (!resolved.ok) {
      const status = resolved.code === 'session-not-found' ? 404 : 409
      return json({ ok: false, error: { code: resolved.code, message: resolved.message } }, status)
    }
    if (resolved.unsupported !== undefined) return json({ ok: true, data: resolved.unsupported }, 200)
    try {
      return json({ ok: true, data: await dependencies.read(resolved.cwd, url) }, 200)
    } catch (error) {
      return json({ ok: true, data: { kind: 'error', code: 'inspect-failed', message: safeMessage(error) } }, 200)
    }
  }
}

/**
 * Read and parse a small JSON body from a Node IncomingMessage.
 * @param {import('node:http').IncomingMessage} req Request.
 * @param {number} limit Largest accepted byte count.
 * @returns {Promise<Record<string, unknown>>} Parsed JSON object.
 */
function readJsonBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    let finished = false
    const fail = (error) => {
      if (finished) return
      finished = true
      reject(error)
    }
    req.on('data', (chunk) => {
      if (finished) return
      const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
      size += buffer.length
      if (size > limit) {
        fail(Object.assign(new Error('Request body is too large'), { status: 413, code: 'body-too-large' }))
        return
      }
      chunks.push(buffer)
    })
    req.on('end', () => {
      if (finished) return
      finished = true
      try {
        const raw = Buffer.concat(chunks).toString('utf8')
        const parsed = JSON.parse(raw === '' ? '{}' : raw)
        if (parsed === null || typeof parsed !== 'object' || Array.isArray(parsed)) {
          reject(Object.assign(new Error('A JSON object is required'), { status: 400, code: 'bad-request' }))
          return
        }
        resolve(parsed)
      } catch {
        reject(Object.assign(new Error('Malformed JSON body'), { status: 400, code: 'bad-request' }))
      }
    })
    req.on('error', (error) => fail(error))
  })
}

/**
 * @param {import('node:http').ServerResponse} res Response.
 * @param {unknown} body JSON payload.
 * @param {number} [status] HTTP status.
 * @param {Record<string, string>} [headers] Extra headers.
 * @returns {void}
 */
function sendJson(res, body, status = 200, headers = {}) {
  const data = Buffer.from(JSON.stringify(body), 'utf8')
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': String(data.length),
    'cache-control': 'no-store',
    ...headers,
  })
  res.end(data)
}

let cachedNodeBin

/**
 * Directory holding a Node executable bundled with the DSH desktop runtime.
 * The DSH worktree service allocates its checkout pool through `node`
 * (configurable as its `nodeCommand`); a desktop install that does not put
 * Node on PATH would otherwise fail that step with `'node' was not found`.
 * @returns {string | null} Directory containing `node` / `node.exe`, when present.
 */
function bundledNodeBinDir() {
  if (cachedNodeBin !== undefined) return cachedNodeBin
  cachedNodeBin = null
  const homes = []
  if (typeof process.env.DSH_HOME === 'string' && process.env.DSH_HOME !== '') homes.push(process.env.DSH_HOME)
  try {
    homes.push(path.join(os.homedir(), '.dsh'))
  } catch {
    // No home directory: no fallback location.
  }
  for (const home of new Set(homes)) {
    const runtimes = path.join(home, 'dsh-runtimes')
    let entries
    try {
      entries = fs.readdirSync(runtimes, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      if (!entry.isDirectory()) continue
      for (const dir of [
        path.join(runtimes, entry.name, 'dependencies', 'node', 'bin'),
        path.join(runtimes, entry.name, 'dependencies', 'node'),
      ]) {
        const executable = path.join(dir, process.platform === 'win32' ? 'node.exe' : 'node')
        try {
          fs.accessSync(executable, fs.constants.X_OK)
          cachedNodeBin = dir
          return cachedNodeBin
        } catch {
          // Try the next bundled runtime layout.
        }
      }
    }
  }
  return cachedNodeBin
}

let pathPatch = { depth: 0, key: '', original: undefined }

/**
 * Temporarily make the DSH-bundled Node visible to subprocesses that resolve
 * `node` from PATH, restoring PATH once the worktree call settles.
 * @template T
 * @param {() => Promise<T>} work Deferred operation.
 * @returns {Promise<T>} Result of `work`.
 */
async function withBundledNodeOnPath(work) {
  const dir = bundledNodeBinDir()
  if (dir === null) return await work()
  if (pathPatch.depth > 0) {
    pathPatch.depth += 1
    try {
      return await work()
    } finally {
      pathPatch.depth -= 1
    }
  }
  const key = Object.keys(process.env).find(name => name.toLowerCase() === 'path') ?? 'PATH'
  const current = process.env[key] ?? ''
  if (current.split(path.delimiter).some(segment => segment !== '' && segment.toLowerCase() === dir.toLowerCase())) {
    return await work()
  }
  pathPatch = { depth: 1, key, original: process.env[key] }
  process.env[key] = `${dir}${path.delimiter}${current}`
  try {
    return await work()
  } finally {
    pathPatch.depth -= 1
    if (pathPatch.depth === 0) {
      if (pathPatch.original === undefined) delete process.env[pathPatch.key]
      else process.env[pathPatch.key] = pathPatch.original
      pathPatch = { depth: 0, key: '', original: undefined }
    }
  }
}

/**
 * Create the POST endpoint that creates a branch and linked worktree through
 * the DSH `worktrees` service and enters it for the Session. The service owns
 * validation, Git worktree registration, working-directory publication, the
 * retained-artifacts error contract, and the Session-log record.
 *
 * @param {{
 *   resolveSession: (sessionId: string) => ({ ok: true, cwd: string } | { ok: true, unsupported: object } | { ok: false, code: string, message: string }),
 *   getAgent: (sessionId: string) => object | undefined,
 *   getWorktrees: () => { create: (agent: object, request: object) => Promise<{ path: string, branch: string, baseCommit: string, repositoryRoot: string }> } | undefined,
 * }} dependencies Lookups for the Session's directory, live Agent, and the optional worktree service.
 * @returns {(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => Promise<void>} Web route handler.
 */
export function createWorktreeHandler(dependencies) {
  return async function worktreeHandler(req, res) {
    const method = String(req?.method ?? 'GET').toUpperCase()
    if (method !== 'POST') {
      sendJson(res, { ok: false, error: { code: 'method-not-allowed', message: 'Use POST' } }, 405, { allow: 'POST' })
      return
    }
    let body
    try {
      body = await readJsonBody(req, MAX_BODY_BYTES)
    } catch (error) {
      const status = typeof error?.status === 'number' ? error.status : 400
      sendJson(res, { ok: false, error: { code: error?.code ?? 'bad-request', message: safeMessage(error) } }, status)
      return
    }
    const sessionId = typeof body.sessionId === 'string' ? body.sessionId : ''
    if (!SESSION_ID.test(sessionId)) {
      sendJson(res, { ok: false, error: { code: 'invalid-session', message: 'A valid sessionId is required' } }, 400)
      return
    }

    let from
    let fetch = false
    if (body.from !== undefined && body.from !== null && body.from !== '') {
      if (typeof body.from !== 'string' || /[\s\0]/.test(body.from)) {
        sendJson(res, { ok: false, error: { code: 'invalid-base', message: 'Base must be a local or remote-tracking branch ref' } }, 400)
        return
      }
      if (body.from.startsWith('refs/heads/') && body.from.length > 'refs/heads/'.length) {
        from = body.from
      } else if (body.from.startsWith('refs/remotes/') && body.from.length > 'refs/remotes/'.length) {
        from = body.from
        fetch = true
      } else {
        sendJson(res, { ok: false, error: { code: 'invalid-base', message: 'Base must be a local or remote-tracking branch ref' } }, 400)
        return
      }
    }
    let name
    if (body.name !== undefined && body.name !== null && body.name !== '') {
      if (typeof body.name !== 'string' || body.name.length > 200 || body.name.includes('\0')) {
        sendJson(res, { ok: false, error: { code: 'invalid-name', message: 'Branch name must be a non-empty string under 200 characters' } }, 400)
        return
      }
      name = body.name
    }

    let resolved
    try {
      resolved = dependencies.resolveSession(sessionId)
    } catch (error) {
      sendJson(res, { ok: false, error: { code: 'internal', message: safeMessage(error) } }, 500)
      return
    }
    if (!resolved.ok) {
      sendJson(res, { ok: false, error: { code: resolved.code, message: resolved.message } }, resolved.code === 'session-not-found' ? 404 : 409)
      return
    }
    if (resolved.unsupported !== undefined) {
      sendJson(res, { ok: false, error: { code: 'unsupported', message: 'Worktree creation is only available for local checkouts' } }, 409)
      return
    }
    const worktrees = dependencies.getWorktrees()
    if (worktrees === undefined || worktrees === null || typeof worktrees.create !== 'function') {
      sendJson(res, { ok: false, error: { code: 'worktree-unavailable', message: 'The DSH worktree service is not mounted; enable @deepseek-ai/dsh-experimental-tool-worktree' } }, 503)
      return
    }
    let agent
    try {
      agent = dependencies.getAgent(sessionId)
    } catch {
      agent = undefined
    }
    if (agent === undefined || agent === null) {
      sendJson(res, { ok: false, error: { code: 'agent-unavailable', message: 'The session is not ready for worktree creation yet' } }, 409)
      return
    }
    try {
      const request = {
        ...(name === undefined ? {} : { name }),
        ...(from === undefined ? {} : { from }),
        ...(fetch ? { fetch: true } : {}),
      }
      // DSH desktop can run without Node on PATH; the worktree service's
      // directory allocation uses `node` unless its nodeCommand is configured.
      // Prefer a bundled runtime for this call, then restore the environment.
      const created = await withBundledNodeOnPath(() => worktrees.create(agent, request))
      sendJson(res, {
        ok: true,
        data: {
          kind: 'created',
          path: created.path,
          branch: created.branch,
          baseCommit: created.baseCommit,
          repositoryRoot: created.repositoryRoot,
        },
      }, 200)
    } catch (error) {
      const code = error !== null && typeof error === 'object' && typeof error.code === 'string' ? error.code : 'worktree-failed'
      const status = code === 'WORKTREE_INVALID_ARGUMENT' || code === 'invalid-name'
        ? 400
        : code === 'WORKTREE_UNAVAILABLE'
          ? 503
          : 409
      sendJson(res, { ok: false, error: { code, message: safeMessage(error) } }, status)
    }
  }
}

/**
 * Create the POST endpoint that switches the Session's checkout to an existing
 * local branch, or creates a local tracking branch for a remote-tracking ref.
 * The browser supplies only a Session id and a full branch ref; the branch
 * must exist in the repository's own listing and no force/discard option is
 * ever used.
 *
 * @param {{
 *   resolveSession: (sessionId: string) => ({ ok: true, cwd: string } | { ok: true, unsupported: object } | { ok: false, code: string, message: string }),
 *   performSwitch: (cwd: string, ref: string) => Promise<{ kind: 'switched', branch: string, ref?: string, tracking?: boolean } | { kind: 'error', code: string, message: string }>,
 * }} dependencies Directory lookup and the switch operation.
 * @returns {(req: import('node:http').IncomingMessage, res: import('node:http').ServerResponse) => Promise<void>} Web route handler.
 */
export function createSwitchHandler(dependencies) {
  return async function switchHandler(req, res) {
    const method = String(req?.method ?? 'GET').toUpperCase()
    if (method !== 'POST') {
      sendJson(res, { ok: false, error: { code: 'method-not-allowed', message: 'Use POST' } }, 405, { allow: 'POST' })
      return
    }
    let body
    try {
      body = await readJsonBody(req, MAX_BODY_BYTES)
    } catch (error) {
      const status = typeof error?.status === 'number' ? error.status : 400
      sendJson(res, { ok: false, error: { code: error?.code ?? 'bad-request', message: safeMessage(error) } }, status)
      return
    }
    const sessionId = typeof body.sessionId === 'string' ? body.sessionId : ''
    if (!SESSION_ID.test(sessionId)) {
      sendJson(res, { ok: false, error: { code: 'invalid-session', message: 'A valid sessionId is required' } }, 400)
      return
    }
    const ref = typeof body.branch === 'string' ? body.branch : ''
    const validRef = (ref.startsWith('refs/heads/') && ref.length > 'refs/heads/'.length)
      || (ref.startsWith('refs/remotes/') && ref.length > 'refs/remotes/'.length)
    if (!validRef || ref.length > 500 || /[\s\0]/.test(ref)) {
      sendJson(res, { ok: false, error: { code: 'switch-invalid-branch', message: 'A branch ref under refs/heads/ or refs/remotes/ is required' } }, 400)
      return
    }
    let resolved
    try {
      resolved = dependencies.resolveSession(sessionId)
    } catch (error) {
      sendJson(res, { ok: false, error: { code: 'internal', message: safeMessage(error) } }, 500)
      return
    }
    if (!resolved.ok) {
      sendJson(res, { ok: false, error: { code: resolved.code, message: resolved.message } }, resolved.code === 'session-not-found' ? 404 : 409)
      return
    }
    if (resolved.unsupported !== undefined) {
      sendJson(res, { ok: false, error: { code: 'unsupported', message: 'Branch switching is only available for local checkouts' } }, 409)
      return
    }
    let result
    try {
      result = await dependencies.performSwitch(resolved.cwd, ref)
    } catch (error) {
      sendJson(res, { ok: false, error: { code: 'switch-failed', message: safeMessage(error) } }, 409)
      return
    }
    if (result !== null && typeof result === 'object' && result.kind === 'switched') {
      sendJson(res, {
        ok: true,
        data: {
          kind: 'switched',
          branch: result.branch,
          ref: typeof result.ref === 'string' ? result.ref : ref,
          tracking: result.tracking === true,
        },
      }, 200)
      return
    }
    const code = result !== null && typeof result === 'object' && typeof result.code === 'string' ? result.code : 'switch-failed'
    const message = result !== null && typeof result === 'object' && typeof result.message === 'string'
      ? result.message
      : 'Could not switch branches'
    const status = code === 'switch-branch-not-found'
      ? 404
      : code === 'switch-invalid-branch'
        ? 400
        : code === 'timeout'
          ? 504
          : 409
    sendJson(res, { ok: false, error: { code, message } }, status)
  }
}

/**
 * Register the endpoints. Cordis owns the disposers through `ctx.inject`; the
 * web server removes nothing on unload by itself.
 *
 * @param {import('@deepseek-ai/cordis').Context} ctx Host plugin context.
 * @param {{ gitCommand?: string, timeoutMs?: number, cacheTtlMs?: number }} [config] Row configuration.
 * @returns {void}
 */
export function apply(ctx, config = {}) {
  const settings = config !== null && typeof config === 'object' ? config : {}
  const gitCommand = typeof settings.gitCommand === 'string' && settings.gitCommand !== ''
    ? settings.gitCommand
    : DEFAULT_GIT_COMMAND
  const timeoutMs = positive(settings.timeoutMs, DEFAULT_TIMEOUT_MS)
  const cacheTtlMs = positive(settings.cacheTtlMs, DEFAULT_CACHE_TTL_MS)

  /** @param {string} sessionId Session id. */
  const resolveSession = (sessionId) => {
    let session
    try {
      session = ctx.sessions.get(sessionId)
    } catch (error) {
      return { ok: false, code: 'session-unavailable', message: safeMessage(error) }
    }
    if (session === undefined || session === null) {
      return { ok: false, code: 'session-not-found', message: 'This session is not live' }
    }
    try {
      const host = typeof ctx.workingDirectory.host === 'function'
        ? ctx.workingDirectory.host(session)
        : undefined
      if (host !== undefined && host !== null) {
        // The files of a remote execution host are not readable here; running
        // Git on a local path that merely shares the name would be misleading.
        return { ok: true, unsupported: { kind: 'unsupported', reason: 'remote-host' } }
      }
      const cwd = ctx.workingDirectory.get(session)
      if (typeof cwd !== 'string' || cwd === '') {
        return { ok: false, code: 'no-directory', message: 'No working directory is recorded for this session' }
      }
      try {
        if (!fs.statSync(cwd).isDirectory()) {
          return { ok: false, code: 'directory-missing', message: 'The working directory of this session no longer exists' }
        }
      } catch {
        return { ok: false, code: 'directory-missing', message: 'The working directory of this session no longer exists' }
      }
      return { ok: true, cwd }
    } catch (error) {
      return { ok: false, code: 'directory-unavailable', message: safeMessage(error) }
    }
  }

  const readOptions = { gitCommand, timeoutMs }
  const statusResource = createStatusResource({
    resolveSession,
    inspect: (cwd) => inspectGitStatus(cwd, readOptions),
    cacheTtlMs,
  })
  const branchesResource = createSessionResource({
    resolveSession,
    read: (cwd) => listBranches(cwd, readOptions),
  })
  const changesResource = createSessionResource({
    resolveSession,
    read: (cwd) => readWorkingTreeChanges(cwd, readOptions),
  })
  const diffResource = createSessionResource({
    resolveSession,
    read: (cwd, url) => readFileDiff(cwd, url.searchParams.get('path') ?? '', readOptions),
  })
  const worktreeHandler = createWorktreeHandler({
    resolveSession,
    getAgent: (sessionId) => {
      const agents = typeof ctx.get === 'function' ? ctx.get('agents') : undefined
      return agents !== undefined && agents !== null && typeof agents.get === 'function' ? agents.get(sessionId) : undefined
    },
    getWorktrees: () => (typeof ctx.get === 'function' ? ctx.get('worktrees') : undefined),
  })
  const switchHandler = createSwitchHandler({
    resolveSession,
    performSwitch: (cwd, ref) => switchBranch(cwd, ref, readOptions),
  })

  ctx.inject(['webServer'], (webCtx) => {
    webCtx.effect(
      () => webCtx.webServer.register({ kind: 'exact', path: STATUS_PATH, resource: statusResource }),
      'dsh-branch-status: read-only git status endpoint',
    )
    webCtx.effect(
      () => webCtx.webServer.register({ kind: 'exact', path: BRANCHES_PATH, resource: branchesResource }),
      'dsh-branch-status: read-only branch list endpoint',
    )
    webCtx.effect(
      () => webCtx.webServer.register({ kind: 'exact', path: CHANGES_PATH, resource: changesResource }),
      'dsh-branch-status: read-only working tree changes endpoint',
    )
    webCtx.effect(
      () => webCtx.webServer.register({ kind: 'exact', path: DIFF_PATH, resource: diffResource }),
      'dsh-branch-status: read-only file diff endpoint',
    )
    webCtx.effect(
      () => webCtx.webServer.register({ kind: 'exact', path: WORKTREE_PATH, handler: worktreeHandler }),
      'dsh-branch-status: worktree creation endpoint',
    )
    webCtx.effect(
      () => webCtx.webServer.register({ kind: 'exact', path: SWITCH_PATH, handler: switchHandler }),
      'dsh-branch-status: branch switch endpoint',
    )
  })
}
