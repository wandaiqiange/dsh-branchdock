import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { realpathSync } from 'node:fs'
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import {
  inspectGitStatus,
  listBranches,
  parseBranchRefs,
  parsePorcelainV2,
  parseWorkingTreeFiles,
  readFileDiff,
  readWorkingTreeChanges,
  switchBranch,
} from '../git.js'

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
  const missing = path.join(os.tmpdir(), `dsh-branch-status-missing-${process.pid}-${Date.now()}`)
  const result = await inspectGitStatus(missing)
  assert.equal(result.kind, 'error')
  assert.equal(result.code, 'directory-missing')
  assert.ok(typeof result.message === 'string' && result.message.length > 0)
  assert.equal((await listBranches(missing)).code, 'directory-missing')
  assert.equal((await readWorkingTreeChanges(missing)).code, 'directory-missing')
  assert.equal((await readFileDiff(missing, 'a.txt')).code, 'directory-missing')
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

test('parseWorkingTreeFiles reads NUL-delimited records, spaces, renames, conflicts and limits', () => {
  const sample = [
    '1 .M N... 100644 100644 100644 1111111111111111111111111111111111111111 1111111111111111111111111111111111111111 src/modified file.txt',
    '1 A. N... 000000 100644 100644 0000000000000000000000000000000000000000 1111111111111111111111111111111111111111 added.txt',
    '2 R. N... 100644 100644 100644 1111111111111111111111111111111111111111 1111111111111111111111111111111111111111 R100 new path.txt',
    'old path.txt',
    'u UU N... 100644 100644 100644 100644 1111111111111111111111111111111111111111 2222222222222222222222222222222222222222 3333333333333333333333333333333333333333 conflict.txt',
    '? 另一份.txt',
    '! ignored.txt',
    '',
  ].join('\0')
  const parsed = parseWorkingTreeFiles(sample)
  assert.equal(parsed.total, 5)
  assert.equal(parsed.truncated, false)
  assert.deepEqual(parsed.files[0], {
    path: 'src/modified file.txt', origPath: null, status: 'M', staged: false, unstaged: true, conflicted: false, untracked: false,
  })
  assert.equal(parsed.files[1].status, 'A')
  assert.equal(parsed.files[1].staged, true)
  assert.deepEqual(parsed.files[2], {
    path: 'new path.txt', origPath: 'old path.txt', status: 'R', staged: true, unstaged: false, conflicted: false, untracked: false,
  })
  assert.equal(parsed.files[3].status, 'U')
  assert.equal(parsed.files[3].conflicted, true)
  assert.deepEqual(parsed.files[4], {
    path: '另一份.txt', origPath: null, status: '?', staged: false, unstaged: false, conflicted: false, untracked: true,
  })
  const limited = parseWorkingTreeFiles(sample, 2)
  assert.equal(limited.files.length, 2)
  assert.equal(limited.total, 5)
  assert.equal(limited.truncated, true)
})

test('parseBranchRefs separates local and remote branches and drops symbolic refs', () => {
  const parsed = parseBranchRefs([
    'refs/heads/main abc123 ',
    'refs/heads/feature/x def456 ',
    'refs/remotes/origin/HEAD abc123 refs/remotes/origin/main',
    'refs/remotes/origin/main abc123 ',
  ].join('\n'))
  assert.deepEqual(parsed.local, [
    { ref: 'refs/heads/main', name: 'main', commit: 'abc123' },
    { ref: 'refs/heads/feature/x', name: 'feature/x', commit: 'def456' },
  ])
  assert.deepEqual(parsed.remotes, [
    { ref: 'refs/remotes/origin/main', name: 'origin/main', commit: 'abc123' },
  ])
})

test('real repositories: branches, working tree file list and read-only diffs', { skip: !hasGit() && 'git is not installed' }, async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'dsh-branch-status-changes-'))
  const repo = path.join(root, 'repo')
  const plain = path.join(root, 'plain')
  try {
    await mkdir(repo)
    await mkdir(plain)
    await mkdir(path.join(repo, 'src'))
    git(repo, 'init', '-b', 'main')
    git(repo, 'config', 'core.autocrlf', 'false')
    await writeFile(path.join(repo, 'src', 'keep.txt'), 'line one\nline two\n')
    await writeFile(path.join(repo, 'rename-me.txt'), 'rename me\n')
    git(repo, 'add', '-A')
    commit(repo, 'initial')

    await writeFile(path.join(repo, 'src', 'keep.txt'), 'line one\nline two changed\n')
    await writeFile(path.join(repo, 'staged.txt'), 'staged content\n')
    git(repo, 'add', 'staged.txt')
    git(repo, 'mv', 'rename-me.txt', 'renamed.txt')
    await mkdir(path.join(repo, 'docs'))
    await writeFile(path.join(repo, 'docs', 'new.md'), 'untracked doc\n')
    await writeFile(path.join(repo, 'new file.txt'), 'untracked text\n')
    git(repo, 'branch', 'feature/x')
    git(repo, 'update-ref', 'refs/remotes/origin/main', 'HEAD')
    git(repo, 'symbolic-ref', 'refs/remotes/origin/HEAD', 'refs/remotes/origin/main')

    const branches = await listBranches(repo)
    assert.equal(branches.kind, 'branches')
    assert.deepEqual(branches.local.map(branch => branch.name).sort(), ['feature/x', 'main'])
    assert.equal(branches.remotes.length, 1)
    assert.equal(branches.remotes[0].ref, 'refs/remotes/origin/main')
    assert.equal(branches.remotes[0].name, 'origin/main')

    const changes = await readWorkingTreeChanges(repo)
    assert.equal(changes.kind, 'changes')
    assert.equal(changes.repoRoot, real(repo))
    assert.equal(changes.total, 5)
    assert.equal(changes.truncated, false)
    const byPath = new Map(changes.files.map(file => [file.path, file]))
    assert.deepEqual(byPath.get('src/keep.txt'), {
      path: 'src/keep.txt', origPath: null, status: 'M', staged: false, unstaged: true, conflicted: false, untracked: false,
    })
    assert.equal(byPath.get('staged.txt').status, 'A')
    assert.equal(byPath.get('staged.txt').staged, true)
    assert.deepEqual(byPath.get('renamed.txt'), {
      path: 'renamed.txt', origPath: 'rename-me.txt', status: 'R', staged: true, unstaged: false, conflicted: false, untracked: false,
    })
    assert.equal(byPath.get('new file.txt').untracked, true)
    assert.equal(byPath.get('new file.txt').status, '?')
    assert.equal(byPath.get('docs/new.md').untracked, true)

    const modifiedDiff = await readFileDiff(repo, 'src/keep.txt')
    assert.equal(modifiedDiff.kind, 'diff')
    assert.equal(modifiedDiff.path, 'src/keep.txt')
    assert.equal(modifiedDiff.truncated, false)
    assert.match(modifiedDiff.patch, /line two changed/)
    assert.match(modifiedDiff.patch, /^diff --git/m)

    const stagedDiff = await readFileDiff(repo, 'staged.txt')
    assert.equal(stagedDiff.kind, 'diff')
    assert.match(stagedDiff.patch, /staged content/)

    const untrackedDiff = await readFileDiff(repo, 'new file.txt')
    assert.equal(untrackedDiff.kind, 'diff')
    assert.equal(untrackedDiff.untracked, true)
    assert.match(untrackedDiff.patch, /untracked text/)

    const outside = await readFileDiff(repo, '../outside.txt')
    assert.equal(outside.kind, 'error')
    assert.equal(outside.code, 'unknown-file')
    const unchanged = await readFileDiff(repo, 'README.md')
    assert.equal(unchanged.kind, 'error')
    assert.equal(unchanged.code, 'unknown-file')

    assert.deepEqual(await listBranches(plain), { kind: 'notGit' })
    assert.deepEqual(await readWorkingTreeChanges(plain), { kind: 'notGit' })
  } finally {
    await rm(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 })
  }
})

test('real repositories: switchBranch switches local branches, tracks a remote-only branch, and never discards conflicting changes', { skip: !hasGit() && 'git is not installed' }, async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'dsh-branch-status-switch-'))
  const repo = path.join(root, 'repo')
  try {
    await mkdir(repo)
    git(repo, 'init', '-b', 'main')
    git(repo, 'config', 'core.autocrlf', 'false')
    await writeFile(path.join(repo, 'shared.txt'), 'main\n')
    git(repo, 'add', '-A')
    commit(repo, 'main')
    git(repo, 'branch', 'feature/x')
    git(repo, 'switch', '-c', 'other')
    await writeFile(path.join(repo, 'shared.txt'), 'other\n')
    git(repo, 'add', 'shared.txt')
    commit(repo, 'other')
    git(repo, 'switch', 'main')
    git(repo, 'remote', 'add', 'origin', path.join(root, 'remote.git'))
    git(repo, 'update-ref', 'refs/remotes/origin/remote-only', 'HEAD')

    const local = await switchBranch(repo, 'refs/heads/feature/x')
    assert.deepEqual(local, { kind: 'switched', branch: 'feature/x', ref: 'refs/heads/feature/x', tracking: false })
    assert.equal((await inspectGitStatus(repo)).branch, 'feature/x')

    const back = await switchBranch(repo, 'refs/heads/main')
    assert.equal(back.kind, 'switched')
    assert.equal((await inspectGitStatus(repo)).branch, 'main')

    const remote = await switchBranch(repo, 'refs/remotes/origin/remote-only')
    assert.equal(remote.kind, 'switched')
    assert.equal(remote.branch, 'remote-only')
    assert.equal(remote.tracking, true)
    assert.equal((await inspectGitStatus(repo)).branch, 'remote-only')
    assert.equal(git(repo, 'rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{upstream}'), 'origin/remote-only')

    // Now that the local tracking branch exists, selecting the remote ref again is refused clearly.
    const exists = await switchBranch(repo, 'refs/remotes/origin/remote-only')
    assert.equal(exists.kind, 'error')
    assert.equal(exists.code, 'switch-local-exists')

    const missing = await switchBranch(repo, 'refs/heads/does-not-exist')
    assert.equal(missing.code, 'switch-branch-not-found')
    const invalid = await switchBranch(repo, 'HEAD')
    assert.equal(invalid.code, 'switch-invalid-branch')

    // Uncommitted work conflicting with the target branch must block the switch and remain intact.
    await switchBranch(repo, 'refs/heads/main')
    await writeFile(path.join(repo, 'shared.txt'), 'dirty main\n')
    const blocked = await switchBranch(repo, 'refs/heads/other')
    assert.equal(blocked.kind, 'error')
    assert.equal(blocked.code, 'switch-failed')
    assert.match(blocked.message, /overwritten by checkout|local changes/i)
    assert.equal((await inspectGitStatus(repo)).branch, 'main')
    assert.equal(await readFileDiff(repo, 'shared.txt').then(result => result.kind), 'diff')
    assert.match(git(repo, 'diff', '--', 'shared.txt'), /\+dirty main/)
    assert.equal(git(repo, 'rev-parse', '--abbrev-ref', 'HEAD'), 'main')
  } finally {
    await rm(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 150 })
  }
})
