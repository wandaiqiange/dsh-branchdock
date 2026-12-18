/**
 * dsh-branch-status — Host half.
 *
 * Serves a read-only JSON endpoint the Client half calls for the New Session
 * badge. The endpoint accepts only a DSH Session id, resolves that Session's
 * committed working directory on the Host, and runs Git there. The browser can
 * never pass an arbitrary path.
 *
 * Route auth is the web server's default (`required`); the endpoint adds no
 * anonymous access and performs no Git writes.
 */
import { inspectGitStatus, safeMessage } from './git.js'
import { DEFAULT_GIT_COMMAND, DEFAULT_TIMEOUT_MS } from './git.js'

export const name = 'dsh-branch-status'

/** Session storage and the committed working directory of each Session. */
export const inject = ['sessions', 'workingDirectory']

/** Exact path registered on the DSH web server. */
export const STATUS_PATH = '/dsh-branch-status/status'

const DEFAULT_CACHE_TTL_MS = 1500
const MAX_CACHE_ENTRIES = 200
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
 * @param {unknown} value HTTP method or other string.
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
 * Register the endpoint. Cordis owns the disposer through `ctx.inject`; the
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
      return { ok: true, cwd }
    } catch (error) {
      return { ok: false, code: 'directory-unavailable', message: safeMessage(error) }
    }
  }

  const resource = createStatusResource({
    resolveSession,
    inspect: (cwd) => inspectGitStatus(cwd, { gitCommand, timeoutMs }),
    cacheTtlMs,
  })

  ctx.inject(['webServer'], (webCtx) => {
    webCtx.effect(
      () => webCtx.webServer.register({ kind: 'exact', path: STATUS_PATH, resource }),
      'dsh-branch-status: read-only git status endpoint',
    )
  })
}
