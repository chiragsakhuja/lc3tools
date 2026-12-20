// beforeunload must decide synchronously, including Save As for untitled buffers.
export function confirmChanges({ editor, $store }, { dialog, file }, report = message => window.alert(message)) {
  if (editor.current_content === editor.original_content) return true

  const current = $store.getters.activeFilePath
  try {
    const choice = dialog.confirmChanges(current)
    if (choice.action === 'discard') return true
    const path = current || choice.path
    if (choice.action !== 'save' || !path) return false

    file.writeText(path, editor.current_content)
    if (!current) $store.commit('setActiveFilePath', path)
    editor.original_content = editor.current_content
    return true
  } catch (error) {
    report('Unable to save changes: ' + error.message)
    return false
  }
}

export function buildSource(lc3, path) {
  if (/\.bin$/i.test(path)) {
    lc3.ConvertBin(path)
  } else {
    lc3.Assemble(path)
  }
}
