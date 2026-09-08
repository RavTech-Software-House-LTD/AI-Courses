import type { FileMeta, TreeNode } from '../types.ts';
import type { FolderSource } from './FolderSource.ts';
import { compareTreeNodes, isHiddenEntryName } from './entryOrder.ts';

/**
 * AD-2 — the `<input webkitdirectory>` adapter, the second and last folder
 * acquisition path. This module and its siblings under `src/lib/sources/` are
 * the **only** place in `src/` allowed to name `webkitRelativePath`.
 *
 * There is no drag-and-drop path: `DataTransferItem.webkitGetAsEntry` appears
 * nowhere in the codebase, because a third acquisition path would defeat the
 * premise of AD-2's single port.
 *
 * AD-5 — the input hands over the whole subtree at once, so the tree is fully
 * materialized before a `FolderSource` exists, exactly as the FSA walk is.
 *
 * AD-22 — ordering, dot-entry exclusion and root naming are shared with the FSA
 * adapter through `entryOrder.ts`, so both adapters emit the same tree for the
 * same folder. The one declared divergence is that a flat `FileList` cannot
 * mention a directory that holds no files, so empty subdirectories are invisible
 * on this path. That is accepted, not worked around.
 */

/**
 * A folder under construction. `children` is a `Map` while the flat list is
 * being threaded so an interior directory is created once no matter how many
 * of its descendants mention it, and is flattened to AD-18's `TreeNode[]` in
 * one ordering pass at the end.
 */
type FolderDraft = {
  path: string;
  name: string;
  children: Map<string, FolderDraft | TreeNode>;
};

function newFolderDraft(path: string, name: string): FolderDraft {
  return { path, name, children: new Map() };
}

function isFolderDraft(value: FolderDraft | TreeNode): value is FolderDraft {
  return !('kind' in value);
}

/**
 * AD-14 — all three fields populated from the `File` the input already handed
 * over, so no metadata is ever fetched lazily at render time, and
 * `File.type === ''` normalizes to `undefined` at this boundary exactly as it
 * does in the FSA adapter.
 */
function metaOf(file: File): FileMeta {
  return {
    size: file.size,
    type: file.type === '' ? undefined : file.type,
    lastModified: file.lastModified,
  };
}

/** AD-18 — a draft becomes a closed `TreeNode`; AD-22 — ordered here, never in the tree. */
function finalizeFolder(draft: FolderDraft): TreeNode {
  const children: TreeNode[] = [];
  for (const child of draft.children.values()) {
    children.push(isFolderDraft(child) ? finalizeFolder(child) : child);
  }
  children.sort(compareTreeNodes);
  return { kind: 'folder', path: draft.path, name: draft.name, children };
}

/**
 * The pure, driveable build: a `File[]` in, a fully materialized tree plus the
 * `File` objects that back it out.
 *
 * Exported separately from the input plumbing for the same reason
 * `buildTreeFromDirectory` is: the picker needs a user gesture and a native OS
 * dialog no driver can operate, but the tree construction — path stripping,
 * dot-entry exclusion, ordering, `'' -> undefined` — can be asserted against a
 * synthetic file list under `node --experimental-strip-types`, with no browser
 * and no bundler.
 *
 * Returns `undefined` for an empty list. A `FileList` with no entries carries
 * no `webkitRelativePath` at all, so there is no first segment to name the root
 * from and nothing to build. The caller turns that into an unnamed empty root
 * rather than a dismissal — see `openFolderWithDirectoryInput`.
 *
 * AD-22's blind spot, stated at its true width: a `webkitdirectory` input
 * reports **files**, so the fallback cannot observe *any* subtree that contains
 * no non-dot files — an empty subdirectory, a subdirectory holding only
 * dotfiles, and the picked root itself when it holds neither. It is not limited
 * to empty subdirectories. The File System Access adapter sees all of them,
 * which is the one place the two adapters legitimately differ.
 */
export function buildTreeFromFileList(
  fileList: readonly File[],
): { root: TreeNode; files: Map<string, File> } | undefined {
  if (fileList.length === 0) {
    return undefined;
  }

  // AD-22 — the root's name is the first segment of `webkitRelativePath`, which
  // is then stripped from every descendant path so AD-4's relative-path
  // identity is byte-identical to the FSA adapter's.
  const rootName = fileList[0].webkitRelativePath.split('/')[0] ?? '';
  const root = newFolderDraft('', rootName);
  const files = new Map<string, File>();

  for (const file of fileList) {
    const segments = file.webkitRelativePath.split('/').slice(1);
    if (segments.length === 0) {
      continue;
    }

    // AD-22 — the FSA walk excludes a dot-entry *before descending into it*, so
    // `.git/config` never reaches its tree. Filtering only the basename here
    // would let that file through and the two adapters would disagree, so every
    // segment of the stripped path is tested.
    if (segments.some(isHiddenEntryName)) {
      continue;
    }

    let parent = root;
    for (let index = 0; index < segments.length - 1; index += 1) {
      const name = segments[index];
      const path = parent.path === '' ? name : `${parent.path}/${name}`;
      const existing = parent.children.get(name);
      if (existing !== undefined && isFolderDraft(existing)) {
        parent = existing;
        continue;
      }
      const created = newFolderDraft(path, name);
      parent.children.set(name, created);
      parent = created;
    }

    const name = segments[segments.length - 1];
    const path = parent.path === '' ? name : `${parent.path}/${name}`;
    parent.children.set(name, { kind: 'file', path, name, meta: metaOf(file) });
    // AD-18 — `TreeNode` carries no handle, so byte access is served from this
    // map, keyed by the AD-4 path, exactly as in the FSA adapter.
    files.set(path, file);
  }

  return { root: finalizeFolder(root), files };
}

/**
 * Opens the folder input and resolves the files it yields.
 *
 * Rejects with an `AbortError` `DOMException` when the user dismisses the
 * dialog, so the caller tells a cancel from a failure by the same name the
 * File System Access picker uses — AD-2's two adapters, one taxonomy.
 *
 * Both `change` and `cancel` are wired. If neither settled the promise the
 * store would sit in `'picking'` forever and the disabled button could never be
 * pressed again, so there is no path here that leaves the promise pending;
 * `cancel` is the modern signal and a `change` carrying zero files is the older
 * one.
 */
function readFilesFromDirectoryInput(): Promise<File[]> {
  return new Promise<File[]>((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.webkitdirectory = true;
    // Off-screen rather than `display: none`: some browsers ignore a click on a
    // fully hidden input. It is removed as soon as the promise settles.
    input.style.position = 'fixed';
    input.style.inset = '0';
    input.style.opacity = '0';
    input.style.pointerEvents = 'none';

    let settled = false;
    const finish = (action: () => void) => {
      if (settled) {
        return;
      }
      settled = true;
      input.remove();
      action();
    };

    input.addEventListener('change', () => {
      const files = input.files === null ? [] : Array.from(input.files);
      finish(() => resolve(files));
    });

    input.addEventListener('cancel', () => {
      finish(() => reject(new DOMException('The user aborted a request.', 'AbortError')));
    });

    document.body.appendChild(input);
    input.click();
  });
}

/**
 * AD-2 — the fallback acquisition path, behind the same `FolderSource` port as
 * the FSA adapter, so nothing downstream can tell which one ran.
 */
export async function openFolderWithDirectoryInput(): Promise<FolderSource> {
  const fileList = await readFilesFromDirectoryInput();

  // An empty list is a *successful* pick of a folder that holds no non-dot
  // files, not a dismissal. `readFilesFromDirectoryInput` already tells the two
  // apart — it rejects with `AbortError` on `cancel` and resolves with `[]` on
  // a `change` carrying no files — so reaching this line at all means the user
  // completed the pick, and re-throwing `AbortError` here would discard that.
  // It used to, and the visible result was a pick that appeared to do nothing:
  // the button stayed on "Choose Folder" and both panes kept the cold-open
  // copy. An unnamed empty root renders "This folder is empty." instead.
  //
  // The name is genuinely unrecoverable: it comes from the first segment of
  // `fileList[0].webkitRelativePath` and there is no `fileList[0]`. The toolbar
  // therefore shows no folder name in this one case, which is the honest
  // rendering of what the fallback can actually observe.
  //
  // Correct-if-reachable, not confirmed-reachable. Whether Chromium's native
  // folder dialog fires `change` with an empty `FileList` when the user selects
  // an empty directory — rather than firing `cancel` — is **unverified**. It
  // could not be settled with the tooling available: driving the input through
  // Playwright goes via CDP `DOM.setFileInputFiles`, which sets the files
  // directly and fires `change` by construction, bypassing the
  // chooser-completion logic that actually decides between the two events. So
  // that observation says nothing about the native dialog, and no automation
  // here can operate it.
  //
  // The branch is still worth having: before it, a `change` carrying zero files
  // and a `cancel` produced byte-identical UI, so this is a strict improvement
  // where the native dialog does fire `change` and an inert no-op where it
  // fires `cancel`. It cannot make either case worse. To settle it, open a page
  // that logs `change` / `cancel` / `input` with `files.length` off a
  // `webkitdirectory` input, and pick a file-free folder by hand.
  const built = buildTreeFromFileList(fileList) ?? {
    root: { kind: 'folder' as const, path: '', name: '', children: [] },
    files: new Map<string, File>(),
  };
  const { root, files } = built;

  return {
    // AD-5 — synchronous: the tree was fully materialized above.
    getRoot(): TreeNode {
      return root;
    },

    /**
     * AD-17 — resolves `undefined` for every foreseeable failure and **never**
     * rejects. The `File` is already in hand here, so the only failure mode is
     * a node this adapter does not know.
     */
    async getFile(node: TreeNode): Promise<File | undefined> {
      if (node.kind !== 'file') {
        return undefined;
      }
      return files.get(node.path);
    },
  };
}
