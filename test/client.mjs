/**
 * Kiểm client half: nạp bundle theo đúng giao thức của Katz (window.__ModuleLoader__),
 * dựng React giả, chạy apply() và xác nhận nó đăng ký một settings.section.
 */
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const source = fs.readFileSync(path.join(here, '..', 'client.js'), 'utf8')

let loaded
const React = {
  createElement: (type, props, ...children) => ({ type, props, children }),
  useState: initial => [initial, () => {}],
  useEffect: () => {},
  useCallback: fn => fn,
}
globalThis.window = {
  __ModuleLoader__: {
    load: bundle => { loaded = bundle },
  },
}

// eslint-disable-next-line no-new-func
new Function(source)()

assert.equal(loaded?.id, 'katz-mcp', 'id bundle phải trùng tên package')
const factory = loaded.factory
assert.equal(typeof factory, 'function')

const registration = {}
const plugin = factory(name => {
  assert.equal(name, 'react', `chỉ được require react, nhận ${name}`)
  return React
})
assert.deepEqual(plugin.inject, ['slots'])
assert.equal(typeof plugin.apply, 'function')

const ctx = {
  slots: {
    inject(name, fn) {
      assert.equal(name, 'settings.section')
      return fn()
    },
    register(options, component) {
      registration.options = options
      registration.component = component
      return () => {}
    },
  },
  effect: fn => fn(),
}
plugin.apply(ctx)

assert.equal(registration.options.name, 'settings.section')
assert.equal(registration.options.id, 'katz')
assert.equal(typeof registration.options.label, 'function')
assert.equal(registration.options.label(), 'Katz')
assert.equal(typeof registration.component, 'function')

// Render một lần với trạng thái "đang nạp": phải trả về cây React hợp lệ, không ném lỗi.
const tree = registration.component({})
assert.equal(typeof tree, 'object')
assert.equal(tree.type, 'div')

// Bundle phải chứa footer tác giả + GitHub như yêu cầu giao diện.
assert.ok(source.includes('Tác giả'), 'phải có nhãn tác giả')
assert.ok(source.includes('https://github.com/Love-or-tire'), 'phải có đường dẫn GitHub')

console.log('client ok', { id: loaded.id, section: registration.options.id, label: registration.options.label() })
