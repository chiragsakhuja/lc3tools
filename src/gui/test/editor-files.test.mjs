import test from 'node:test'
import assert from 'node:assert/strict'
import { confirmChanges, buildSource } from '../src/renderer/components/editor/files.mjs'
import globals from '../src/renderer/store/modules/Globals.js'

function fixture() {
  const store = structuredClone(globals.state)
  const vm = {
    editor: { current_content: 'new', original_content: 'old' },
    $store: {
      get getters() { return { activeFilePath: globals.getters.activeFilePath(store) } },
      commit(name, value) { globals.mutations[name](store, value) }
    }
  }
  return { vm, store }
}

test('unchanged content needs no prompt', () => {
  const { vm } = fixture()
  vm.editor.current_content = 'old'
  assert.equal(confirmChanges(vm, {}), true)
})

test('cancel keeps edits and discard permits replacing the buffer without writing', () => {
  const { vm } = fixture()
  for (const action of ['cancel', 'discard']) {
    const dialog = { confirmChanges: () => ({ action }) }
    assert.equal(confirmChanges(vm, { dialog }), action === 'discard')
    assert.equal(vm.editor.current_content, 'new')
    assert.equal(vm.editor.original_content, 'old')
  }
})

test('save works for both untitled and named files', () => {
  for (const path of [null, 'A.asm']) {
    const { vm } = fixture()
    vm.$store.commit('setActiveFilePath', path)
    const writes = []
    const dialog = { confirmChanges: () => ({ action: 'save', path: 'new.asm' }) }
    const file = { writeText: (...args) => writes.push(args) }
    assert.equal(confirmChanges(vm, { dialog, file }), true)
    assert.deepEqual(writes, [[path || 'new.asm', 'new']])
    assert.equal(vm.editor.original_content, 'new')
    assert.equal(vm.$store.getters.activeFilePath, path || 'new.asm')
  }
})

test('cancelled Save As and failed writes block replacement', () => {
  const { vm } = fixture()
  const file = { writeText() { throw Error('read only') } }
  for (const path of [null, 'new.asm']) {
    const dialog = { confirmChanges: () => ({ action: 'save', path }) }
    assert.equal(confirmChanges(vm, { dialog, file }, () => {}), false)
    assert.equal(vm.editor.original_content, 'old')
    assert.equal(vm.$store.getters.activeFilePath, null)
  }
})

test('a pending build belongs to one source and is consumed only once', () => {
  const { vm, store } = fixture()
  const pending = () => globals.getters.pendingBuild(store)
  vm.$store.commit('setActiveFilePath', 'A.asm')
  vm.$store.commit('markBuilt')
  assert.equal(pending(), 'A.asm')
  vm.$store.commit('setActiveFilePath', 'B.asm')
  assert.equal(pending(), null)
  vm.$store.commit('markBuilt')
  assert.equal(pending(), 'B.asm')
  vm.$store.commit('clearBuild')
  assert.equal(pending(), null)
})

test('binary extensions are case insensitive', () => {
  const calls = []
  const lc3 = { ConvertBin: p => calls.push(['bin', p]), Assemble: p => calls.push(['asm', p]) }
  for (const path of ['a.bin', 'b.BIN', 'c.Bin', 'd.ASM']) buildSource(lc3, path)
  assert.deepEqual(calls, [['bin', 'a.bin'], ['bin', 'b.BIN'], ['bin', 'c.Bin'], ['asm', 'd.ASM']])
})
