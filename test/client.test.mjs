import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import vm from 'node:vm'

const manifest = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const clientSource = fs.readFileSync(new URL('../client.js', import.meta.url), 'utf8')

function loadClient() {
  let definition
  const context = vm.createContext({
    window: {
      __ModuleLoader__: {
        load(value) {
          definition = value
        },
      },
    },
  })
  vm.runInContext(clientSource, context, { filename: 'client.js' })
  assert.ok(definition, 'the client module registers with the DSH module loader')

  const react = {
    createElement: () => null,
    Fragment: Symbol('Fragment'),
    useState: () => [],
    useEffect: () => {},
    useLayoutEffect: () => {},
    useRef: () => ({ current: null }),
    useId: () => 'test-id',
  }
  return definition.factory((name) => {
    assert.equal(name, 'react')
    return react
  })
}

test('the manifest is a DSH 0.4 prerelease with matching engine metadata', () => {
  assert.match(manifest.version, /^\d+\.\d+\.\d+-(?:alpha|beta|rc)\.\d+$/)
  assert.equal(manifest.engines.dsh, '^0.4.0-alpha.1')
  assert.equal(manifest.exports['./client'], './client.js')
  assert.deepEqual(manifest.dsh.client.inject, [
    '@deepseek-ai/dsh-client-locale',
    '@deepseek-ai/dsh-client-ui-conversation',
  ])
})

test('the client registers its localized branch badge in the live 0.4 hero slot', () => {
  const client = loadClient()
  const effects = []
  const calls = { locale: [], inject: [], register: [] }
  let localeActive = false
  let slotActive = false

  const ctx = {
    effect(fn) {
      const disposer = fn()
      if (typeof disposer === 'function') effects.push(disposer)
      return disposer
    },
    locale: {
      register(ns, dictionaries) {
        localeActive = true
        calls.locale.push({ ns, dictionaries })
        return () => { localeActive = false }
      },
    },
    slots: {
      inject(name, callback) {
        calls.inject.push(name)
        return callback()
      },
      register(options, component) {
        slotActive = true
        calls.register.push({ options, component })
        return () => { slotActive = false }
      },
    },
  }

  assert.deepEqual(Array.from(client.inject), ['slots', 'locale'])
  client.apply(ctx)

  assert.deepEqual(calls.inject, ['conversation.hero.options'])
  assert.equal(calls.register.length, 1)
  const [{ options, component }] = calls.register
  assert.equal(options.name, 'conversation.hero.options')
  assert.equal(options.id, 'dsh-branchdock')
  assert.equal(options.order, 0)
  assert.equal(options.locale, 'dsh-branchdock')
  assert.equal(typeof options.inject, 'function')
  assert.equal(typeof component, 'function')

  const injected = options.inject('session-123')
  assert.equal(injected.sessionId, 'session-123')
  assert.equal(typeof injected.loadStatus, 'function')

  assert.equal(calls.locale.length, 1)
  assert.equal(calls.locale[0].ns, 'dsh-branchdock')
  assert.deepEqual(Object.keys(calls.locale[0].dictionaries).sort(), ['en', 'zh'])

  for (const dispose of effects.reverse()) dispose()
  assert.equal(localeActive, false)
  assert.equal(slotActive, false)
})
