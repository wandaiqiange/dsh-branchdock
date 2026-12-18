import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { realpathSync } from 'node:fs'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { inspectGitStatus, parsePorcelainV2 } from '../git.js'

const GIT = process.env.DSH_BRANCH_STATUS_TEST_GIT || 'git'
const HEAD = 'a070a1a174bc11bdf59a257a6bd9cc5a89f09aac'

/** Run a command for test setup; failures surface as thrown errors. */
function git(cwd, ...args) {
  return execFileSync(GIT, ['-C', cwd, ...args], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, GIT_OPTIONAL_LOCKS: '0', GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C' },
  }).trim()
}

/** Commit with a fixed identity and no signing, independent of the user's Git config. */
function commit(cwd, message) {
  return git(cwd, '-c', 'user.name=Badge Tester', '-c', 'user.email=tester@example.invalid', '-c', 'commit.gpgsign=false', '-c', 'core.autocrlf=false', 'commit', '--no-gpg-sign', '-m', message)
}

function hasGit() {
  try {
    execFileSync(GIT, ['--version'], { stdio: 'ignore' })
    return true
  } catch {
    return false
  }
}

/** Git reports long Windows paths through its own resolver; compare against the same real path. */
function real(p) {
  return realpathSync.native(p)
}

const SAMPLE = [
  '# branch.oid a070a1a174bc11bdf59a257a6bd9cc5a89f09aac',
  '# branch.head feature/branch-badge',
  '# branch.upstream origin/feature/branch-badge',
  '# branch.ab +2 -1',
  '1 A. N... 000000 100644 100644 0000000000000000000000000000000000000000 1111111111111111111111111111111111111111 added.txt',
  '1 .M N... 100644 100644 100644 1111111111111111111111111111111111111111 1111111111111111111111111111111111111111 modified.txt',
  '1 MM N... 100644 100644 100644 1111111111111111111111111111111111111111 1111111111111111111111111111111111111111 both.txt',
  '2 R. N... 100644 100644 100644 1111111111111111111111111111111111111111 1111111111111111111111111111111111111111 R100 renamed.txt\told.txt',
  'u UU N... 100644 100644 100644 100644 1111111111111111111111111111111111111111 2222222222222222222222222222222222222222 3333333333333333333333333333333333333333 conflict.txt',
  '? untracked file.txt',
  '? 另一份.txt',
  '! ignored.txt',
].join('\r\n')

test('parsePorcelainV2 reads branch, upstream, ahead/behind and change counts', () => {
  assert.deepEqual(parsePorcelainV2(SAMPLE), {
    branch: 'feature/branch-badge',
    head: HEAD,
    shortHead: 'a070a1a',
    detached: false,
    upstream: 'origin/feature/branch-badge',
    ahead: 2,
    behind: 1,
    staged: 3,
    unstaged: 2,
    conflicted: 1,
    untracked: 2,
    changed: 5,
  })
})

test('parsePorcelainV2 reports a detached HEAD without a branch name', () => {
  const parsed = parsePorcelainV2([
    '# branch.oid abcdef1234567890abcdef1234567890abcdef12',
    '# branch.head (detached)',
  ].join('\n'))
  assert.equal(parsed.branch, null)
  assert.equal(parsed.detached, true)
  assert.equal(parsed.head, 'abcdef1234567890abcdef1234567890abcdef12')
  assert.equal(parsed.shortHead, 'abcdef1')
  assert.equal(parsed.upstream, null)
})

test('parsePorcelainV2 keeps the branch of an unborn HEAD and marks the commit absent', () => {
  const parsed = parsePorcelainV2('# branch.oid (initial)\n# branch.head main\n')
  assert.equal(parsed.branch, 'main')
  assert.equal(parsed.head, null)
  assert.equal(parsed.shortHead, null)
  assert.equal(parsed.detached, false)
})

test('parsePorcelainV2 tolerates empty output and ignored-only records', () => {
  assert.deepEqual(parsePorcelainV2(''), {
    branch: null, head: null, shortHead: null, detached: false, upstream: null,
    ahead: 0, behind: 0, staged: 0, unstaged: 0, conflicted: 0, untracked: 0, changed: 0,
  })
  const parsed = parsePorcelainV2('! ignored-dir/\n')
  assert.equal(parsed.changed, 0)
  assert.equal(parsed.untracked, 0)
})

test('inspectGitStatus reports an error, not a non-Git directory, for a missing git executable', async () => {
  const result = await inspectGitStatus(os.tmpdir(), { gitCommand: 'definitely-no-such-git-executable-7c1f' })
  assert.equal(result.kind, 'error')
  assert.equal(result.code, 'git-unavailable')
})

test('inspectGitStatus reports a missing directory as an error rather than rejecting', async () => {
  const missing = path.join(os.tmpdir(), `dsh-branch-status-missing-${process.pid}`)
  const result = await inspectGitStatus(missing)
  assert.equal(result.kind, 'error')
  assert.ok(typeof result.message === 'string' && result.message.length > 0)
})

test('real repositories: branch, dirty counts, switch, detached HEAD, worktree and non-Git directory', { skip: !hasGit() && 'git is not installed' }, async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'dsh-branch-status-'))
  const repo = path.join(root, 'main-repo')
  const bare = path.join(root, 'remote.git')
  const other = path.join(root, 'other-clone')
  const worktree = path.join(root, 'wt-checkout')
  const plain = path.join(root, 'not-a-repo')
  let removed = false
  try {
    await mkdir(repo)
    await mkdir(plain)
    git(repo, 'init', '-b', 'main')
    git(repo, 'config', 'core.autocrlf', 'false')
    await writeFile(path.join(repo, 'tracked.txt'), 'one\n')
    // First commit has no upstream and no changes yet.
    git(repo, 'add', 'tracked.txt')
    commit(repo, 'first')
    let status = await inspectGitStatus(repo)
    assert.equal(status.kind, 'git')
    assert.equal(status.branch, 'main')
    assert.equal(status.detached, false)
    assert.equal(status.repoName, 'main-repo')
    assert.equal(status.repoRoot, real(repo))
    assert.equal(status.isWorktree, false)
    assert.equal(status.shortHead, git(repo, 'rev-parse', '--short=7', 'HEAD'))
    assert.equal(status.head, git(repo, 'rev-parse', 'HEAD'))
    assert.equal(status.upstream, null)
    assert.equal(status.ahead, 0)
    assert.equal(status.behind, 0)
    assert.equal(status.changed, 0)
    assert.equal(status.untracked, 0)

    // One staged file, one tracked file modified in the worktree, one untracked file.
    await writeFile(path.join(repo, 'tracked.txt'), 'two\n')
    await writeFile(path.join(repo, 'staged.txt'), 'new\n')
    git(repo, 'add', 'staged.txt')
    await writeFile(path.join(repo, 'untracked.txt'), 'untracked\n')
    status = await inspectGitStatus(repo)
    assert.equal(status.staged, 1)
    assert.equal(status.unstaged, 1)
    assert.equal(status.untracked, 1)
    assert.equal(status.changed, 2)

    git(repo, 'add', 'tracked.txt')
    commit(repo, 'second')
    status = await inspectGitStatus(repo)
    assert.equal(status.changed, 0)
    assert.equal(status.untracked, 1)

    // A branch with a slash is returned verbatim.
    git(repo, 'checkout', '-b', 'feature/branch-badge')
    status = await inspectGitStatus(repo)
    assert.equal(status.branch, 'feature/branch-badge')

    // Ahead/behind against a real upstream.
    git(root, 'init', '--bare', bare)
    git(repo, 'remote', 'add', 'origin', bare)
    git(repo, 'push', '--set-upstream', 'origin', 'feature/branch-badge')
    status = await inspectGitStatus(repo)
    assert.equal(status.upstream, 'origin/feature/branch-badge')
    assert.equal(status.ahead, 0)
    assert.equal(status.behind, 0)
    await writeFile(path.join(repo, 'ahead.txt'), 'ahead\n')
    git(repo, 'add', 'ahead.txt')
    commit(repo, 'ahead commit')
    git(root, 'clone', bare, other)
    git(other, 'checkout', 'feature/branch-badge')
    await writeFile(path.join(other, 'behind.txt'), 'behind\n')
    git(other, 'add', 'behind.txt')
    commit(other, 'behind commit')
    git(other, 'push')
    git(repo, 'fetch', '--quiet', 'origin')
    status = await inspectGitStatus(repo)
    assert.equal(status.ahead, 1)
    assert.equal(status.behind, 1)

    // Linked worktree: own branch, flagged as worktree, named after the main checkout.
    git(repo, 'worktree', 'add', '-b', 'wt-branch', worktree)
    status = await inspectGitStatus(worktree)
    assert.equal(status.kind, 'git')
    assert.equal(status.branch, 'wt-branch')
    assert.equal(status.isWorktree, true)
    assert.equal(status.repoName, 'main-repo')
    assert.equal(status.repoRoot, real(worktree))
    removed = true
    git(repo, 'worktree', 'remove', '--force', worktree)
    removed = false

    // Detached HEAD has no branch name but keeps its short commit.
    git(repo, 'checkout', '--detach', 'HEAD')
    status = await inspectGitStatus(repo)
    assert.equal(status.branch, null)
    assert.equal(status.detached, true)
    assert.equal(status.shortHead, git(repo, 'rev-parse', '--short=7', 'HEAD'))

    // A plain directory is silent rather than an error.
    status = await inspectGitStatus(plain)
    assert.deepEqual(status, { kind: 'notGit' })
  } finally {
    if (removed) {
      try { git(repo, 'worktree', 'remove', '--force', worktree) } catch { /* best effort cleanup */ }
    }
    await rm(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 })
  }
})

test('runGit refuses to inherit a GIT_DIR that points elsewhere', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'dsh-branch-status-env-'))
  const repo = path.join(root, 'repo')
  const other = path.join(root, 'other')
  try {
    await mkdir(repo)
    await mkdir(other)
    git(repo, 'init', '-b', 'main')
    git(other, 'init', '-b', 'other')
    await writeFile(path.join(other, 'x.txt'), 'x\n')
    git(other, 'add', 'x.txt')
    commit(other, 'other commit')
    // If GIT_DIR leaked into our inspector, `status` here would inspect `other`.
    const previous = process.env.GIT_DIR
    process.env.GIT_DIR = path.join(other, '.git')
    try {
      const status = await inspectGitStatus(repo)
      assert.equal(status.kind, 'git')
      assert.equal(status.branch, 'main')
      assert.equal(status.repoRoot, real(repo))
    } finally {
      if (previous === undefined) delete process.env.GIT_DIR
      else process.env.GIT_DIR = previous
    }
  } finally {
    await rm(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 })
  }
})
