# AD checklist — one mechanical check per decision

| AD | Check (grep / command) | Files | Violation means |
| --- | --- | --- | --- |
| AD-2 | `grep -rn "showDirectoryPicker\|webkitRelativePath\|FileSystemDirectoryHandle" src --include=*.ts --include=*.tsx` | must only hit `src/lib/sources/**` | a second acquisition path leaked out of the port |
| AD-6 | `grep -rn "useState" src/components` | any hit that another component could observe | shared state outside the store |
| AD-6 | `grep -n "type AppState" -A 14 src/state/appReducer.ts` | count fields | store widened without a declared deviation |
| AD-7 | `grep -rn "throw " src/lib/detail` | any hit | deep detail must never throw (return `unreadable`) |
| AD-8/16 | `grep -n "getFile\|FolderSource" src/lib/detail/registry.ts` | any hit | registry is a pure lookup; handlers take a `File` |
| AD-10 | `grep -c 'role="treeitem"\|aria-level\|aria-expanded\|aria-selected\|role="group"' src/components/TreeRow.tsx` | must be ≥ 4 | treeview semantics lost |
| AD-11 | `grep -rn "#[0-9a-fA-F]\{3,8\}" src/styles src/components --include=*.css --include=*.tsx \| grep -v tokens.css` | any hit | hard-coded design value |
| AD-12 | `grep -rn "fetch(\|XMLHttpRequest\|localStorage\|sessionStorage\|indexedDB\|createWritable\|showSaveFilePicker\|removeEntry" src` | any hit | network / persistence / write |
| AD-12 | `grep -rn "mode:" src/lib/sources/fsaSource.ts` | must be `'read'` | picker opened writable |
| AD-13 | `grep -n "path !== state.selectedPath\|path === state.selectedPath" src/state/appReducer.ts` | must exist for `DEEP_DETAIL_RESOLVED` and `PREVIEW_URL_RESOLVED` | stale result can land under another row |
| AD-14/7 | `grep -rn "null\b\|'unknown'\|\"unknown\"" src/lib src/state` | any hit outside a comment | absence not `undefined` |
| AD-18 | `grep -rn "\.children\b" src --include=*.tsx --include=*.ts \| grep -v "kind === 'folder'"` | inspect hits | folder test by `children` instead of `kind` |
| AD-18 | `grep -rn "'meta' in\|\.meta &&\|endsWith('\.\(png\|jpg\)" src` | any hit | file test by `meta` / extension |
| AD-22 | `grep -rn "localeCompare\|\.sort(" src/lib/sources` | must only hit `entryOrder.ts` | a second comparator |
| AD-22 | `npm test` | PASS | adapters diverged |
| AD-23 | `grep -rn "image/jpeg\|image/png\|\.jpe\?g'\|\.png'" src \| grep -v fileKind.ts` | any hit | a second image list |
| layer | `grep -rn "from 'react'\|/state/\|/components/" src/lib` | any hit | upward import from the core |
| style | `grep -rn "from '\.\./.*\.ts'" src/lib/sources` and `grep -rn "from '\.\./.*\.ts'" src/lib/detail src/state src/components` | first must be all, second none | import-specifier convention broken |
