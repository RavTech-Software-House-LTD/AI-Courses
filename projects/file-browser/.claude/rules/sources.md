---
paths: ["src/lib/sources/**"]
---

# Folder-source adapters

<!-- Path-scoped: costs zero tokens until a file under src/lib/sources/ is read.
     Show it appearing in /context after `Read src/lib/sources/pickFolder.ts`. -->

- Relative imports **in this folder carry the `.ts` extension**
  (`./entryOrder.ts`, `../types.ts`). Node's ESM resolver drives these files
  directly in `checks/adapter-parity.ts`; an extensionless value import breaks
  that run. Type-only imports carry it too so one file never mixes styles.
- Both adapters must build **byte-identical `TreeNode` trees** for the same
  folder: same `compareTreeNodes` sort, same dot-entry exclusion
  (`isHiddenEntryName`), same root naming. The one declared divergence is that
  `webkitdirectory` cannot observe an empty subdirectory.
- `showDirectoryPicker`, `FileSystemDirectoryHandle`, `FileSystemFileHandle`,
  and `webkitRelativePath` are referenced **here and nowhere else**.
  `pickFolder.ts` is the one capability check (a try/catch, not `typeof`).
- The walk never aborts: an unreadable directory becomes
  `{ kind: 'folder', children: [], unreadable: true }` (AD-18).
- `getFile` never rejects; `undefined` is the foreseeable failure (AD-17).
- After any edit here run `npm test` (the parity check) before reporting done.
