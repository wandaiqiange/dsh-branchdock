/**
 * Read-only Git inspection for the New Session branch badge.
 *
 * One `git status --porcelain=v2 --branch` call yields the checked-out branch,
 * the HEAD commit, the upstream's ahead/behind counts and the change summary.
 * A second `git rev-parse` only names the repository root and tells a linked
 * worktree from the main checkout. Nothing here writes to the repository.
 */
import { execFile } from 'node:child_process'
import { realpathSync } from 'node:fs'
import path from 'node:path'

export const DEFAULT_GIT_COMMAND = 'git'
export const DEFAULT_TIMEOUT_MS = 5000
export const MAX_OUTPUT_BYTES = 8 * 1024 * 1024
const MAX_MESSAGE_LENGTH = 320

/** Variables that could redirect Git to a repository other than the one in `cwd`. */
const LOCATION_VARIABLES = [
  'GIT_DIR',
  'GIT_WORK_TREE',
  'GIT_INDEX_FILE',
  'GIT_OBJECT_DIRECTORY',
  'GIT_ALTERNATE_OBJECT_DIRECTORIES',
  'GIT_COMMON_DIR',
  'GIT_NAMESPACE',
  'GIT_PREFIX',
  'GIT_CEILING_DIRECTORIES',
  'GIT_DISCOVERY_ACROSS_FILESYSTEM',
]

/**
 * Environment for a read-only Git query: no inherited repository selector, no
 * optional index lock, no prompts, no pager and no lazy object fetching.
 * @returns {NodeJS.ProcessEnv} A fresh environment object.
 */
function gitEnvironment() {
  const env = { ...process.env }
  for (const key of LOCATION_VARIABLES) delete env[key]
  env.GIT_OPTIONAL_LOCKS = '0'
  env.GIT_TERMINAL_PROMPT = '0'
  env.GIT_PAGER = 'cat'
  env.GIT_NO_LAZY_FETCH = '1'
  env.LC_ALL = 'C'
  return env
}

/**
 * @param {unknown} error An error thrown by a caller.
 * @returns {string} A single-line message bounded for the wire.
 */
export function safeMessage(error) {
  const raw = error instanceof Error ? error.message : String(error ?? 'unknown error')
  const first = raw.split(/\r?\n/).map(line => line.trim()).find(Boolean) ?? 'unknown error'
  return first.slice(0, MAX_MESSAGE_LENGTH)
}

/**
 * @param {string} stderr Git's diagnostic stream.
 * @param {string | undefined} fallback Message to use when stderr is empty.
 * @returns {string} The first useful diagnostic line.
 */
function diagnostic(stderr, fallback) {
  const first = String(stderr ?? '').split(/\r?\n/).map(line => line.trim()).find(Boolean)
  const message = first ?? fallback ?? 'git failed'
  return message.slice(0, MAX_MESSAGE_LENGTH)
}

/**
 * Run Git without a shell, in a bounded child process.
 * @param {string} cwd Directory to query.
 * @param {readonly string[]} args Arguments after the global `-C <cwd>`.
 * @param {{ gitCommand?: string, timeoutMs?: number }} options Executable and deadline.
 * @returns {Promise<{ ok: true, stdout: string } | { ok: false, code: 'timeout' | 'output-too-large' | 'git-unavailable' | 'exit', stderr: string, message: string }>} Outcome.
 */
export function runGit(cwd, args, options = {}) {
  const gitCommand = typeof options.gitCommand === 'string' && options.gitCommand !== ''
    ? options.gitCommand
    : DEFAULT_GIT_COMMAND
  const requestedTimeout = Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
    ? options.timeoutMs
    : DEFAULT_TIMEOUT_MS
  const timeoutMs = Math.max(1, Math.floor(requestedTimeout))
  const argv = ['--no-optional-locks', '-C', cwd, ...args]
  return new Promise((resolve) => {
    execFile(gitCommand, argv, {
      cwd,
      env: gitEnvironment(),
      encoding: 'utf8',
      timeout: timeoutMs,
      maxBuffer: MAX_OUTPUT_BYTES,
      windowsHide: true,
      shell: false,
    }, (error, stdout, stderr) => {
      if (error === null || error === undefined) {
        resolve({ ok: true, stdout: String(stdout ?? '') })
        return
      }
      const text = String(stderr ?? '')
      if (error.killed || error.signal) {
        resolve({ ok: false, code: 'timeout', stderr: text, message: `git did not answer within ${timeoutMs} ms` })
        return
      }
      if (error.code === 'ERR_CHILD_PROCESS_STDIO_MAXBUFFER') {
        resolve({ ok: false, code: 'output-too-large', stderr: text, message: 'git produced more output than the badge can read' })
        return
      }
      if (typeof error.code === 'string') {
        // ENOENT (no such git executable or cwd), EACCES, and other spawn errors.
        resolve({ ok: false, code: 'git-unavailable', stderr: text, message: diagnostic(text, safeMessage(error)) })
        return
      }
      resolve({ ok: false, code: 'exit', stderr: text, message: diagnostic(text, safeMessage(error)) })
    })
  })
}

/**
 * Parse the output of `git status --porcelain=v2 --branch`.
 *
 * Recognized records: branch headers (`# branch.*`), ordinary and renamed
 * changes (`1 `, `2 `), unmerged entries (`u `), and untracked entries (`? `).
 * Path text is never interpreted, only the two status characters are read.
 *
 * @param {string} text Porcelain v2 output.
 * @returns {{
 *   branch: string | null, head: string | null, shortHead: string | null, detached: boolean,
 *   upstream: string | null, ahead: number, behind: number,
 *   staged: number, unstaged: number, conflicted: number, untracked: number, changed: number,
 * }} Parsed checkout state. `changed` counts tracked files with any change; `staged` and
 *   `unstaged` count the two index sides separately, so one file may count in both.
 */
export function parsePorcelainV2(text) {
  const state = {
    branch: null,
    head: null,
    detached: false,
    upstream: null,
    ahead: 0,
    behind: 0,
    staged: 0,
    unstaged: 0,
    conflicted: 0,
    untracked: 0,
    changed: 0,
  }
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    if (raw === '') continue
    if (raw.startsWith('# branch.oid ')) {
      const oid = raw.slice('# branch.oid '.length).trim()
      state.head = oid === '' || oid === '(initial)' ? null : oid
      continue
    }
    if (raw.startsWith('# branch.head ')) {
      const head = raw.slice('# branch.head '.length).trim()
      state.detached = head === '(detached)'
      state.branch = state.detached || head === '' ? null : head
      continue
    }
    if (raw.startsWith('# branch.upstream ')) {
      const upstream = raw.slice('# branch.upstream '.length).trim()
      state.upstream = upstream === '' ? null : upstream
      continue
    }
    if (raw.startsWith('# branch.ab ')) {
      const match = /^\+(\d+) -(\d+)$/.exec(raw.slice('# branch.ab '.length).trim())
      if (match !== null) {
        state.ahead = Number(match[1])
        state.behind = Number(match[2])
      }
      continue
    }
    if (raw.startsWith('1 ') || raw.startsWith('2 ')) {
      // `1 <XY> ...` or `2 <XY> ...`: the second token is the index/worktree status pair.
      const xy = raw.split(' ', 3)[1] ?? '..'
      if (xy[0] !== undefined && xy[0] !== '.') state.staged += 1
      if (xy[1] !== undefined && xy[1] !== '.') state.unstaged += 1
      state.changed += 1
      continue
    }
    if (raw.startsWith('u ')) {
      state.conflicted += 1
      state.changed += 1
      continue
    }
    if (raw.startsWith('? ')) {
      state.untracked += 1
    }
  }
  return {
    branch: state.branch,
    head: state.head,
    shortHead: state.head === null ? null : state.head.slice(0, 7),
    detached: state.detached,
    upstream: state.upstream,
    ahead: state.ahead,
    behind: state.behind,
    staged: state.staged,
    unstaged: state.unstaged,
    conflicted: state.conflicted,
    untracked: state.untracked,
    changed: state.changed,
  }
}

/**
 * Inspect the checkout that contains `cwd`.
 * @param {string} cwd The Session's working directory.
 * @param {{ gitCommand?: string, timeoutMs?: number }} options Executable and deadline.
 * @returns {Promise<
 *   | { kind: 'git', repoRoot: string | null, repoName: string | null, isWorktree: boolean,
 *       branch: string | null, head: string | null, shortHead: string | null, detached: boolean,
 *       upstream: string | null, ahead: number, behind: number,
 *       staged: number, unstaged: number, conflicted: number, untracked: number, changed: number }
 *   | { kind: 'notGit' }
 *   | { kind: 'error', code: string, message: string }
 * >} Status to show; `notGit` stays silent in the UI.
 */
export async function inspectGitStatus(cwd, options = {}) {
  const gitCommand = typeof options.gitCommand === 'string' && options.gitCommand !== ''
    ? options.gitCommand
    : DEFAULT_GIT_COMMAND
  const timeoutMs = Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
    ? options.timeoutMs
    : DEFAULT_TIMEOUT_MS
  if (typeof cwd !== 'string' || cwd === '') {
    return { kind: 'error', code: 'no-directory', message: 'No working directory is recorded for this session' }
  }
  const status = await runGit(cwd, [
    '-c', 'core.quotepath=false',
    'status', '--porcelain=v2', '--branch', '--untracked-files=normal',
  ], { gitCommand, timeoutMs })
  if (!status.ok) {
    if (status.code === 'exit' && /not a git repository|must be run in a work tree/i.test(status.stderr)) {
      return { kind: 'notGit' }
    }
    return { kind: 'error', code: status.code, message: status.message }
  }
  const parsed = parsePorcelainV2(status.stdout)

  // Repository root and whether the checkout is a linked worktree. This is
  // display context only: failure to read it leaves the branch information intact.
  let repoRoot = null
  let repoName = null
  let isWorktree = false
  const rev = await runGit(cwd, ['rev-parse', '--show-toplevel', '--git-dir', '--git-common-dir'], { gitCommand, timeoutMs })
  if (rev.ok) {
    const lines = rev.stdout.split(/\r?\n/)
    if (typeof lines[0] === 'string' && lines[0] !== '') {
      repoRoot = path.normalize(lines[0])
      try {
        // Git can report a Windows 8.3 short path; show the real checkout path.
        repoRoot = realpathSync.native(repoRoot)
      } catch {
        // Keep Git's answer when the real path cannot be resolved.
      }
      const name = path.basename(repoRoot)
      repoName = name === '' ? null : name
    }
    if (typeof lines[1] === 'string' && lines[1] !== '' && typeof lines[2] === 'string' && lines[2] !== '') {
      isWorktree = path.resolve(cwd, lines[1]) !== path.resolve(cwd, lines[2])
      if (isWorktree) {
        // The top-level of a linked worktree is its own checkout directory.
        // Name the repository after the main checkout that owns the shared Git dir.
        const mainCheckout = path.basename(path.dirname(path.resolve(cwd, lines[2])))
        if (mainCheckout !== '') repoName = mainCheckout
      }
    }
  }
  return { kind: 'git', repoRoot, repoName, isWorktree, ...parsed }
}
