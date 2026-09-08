/**
 * Adapter parity and ordering checks — the project's one committed regression gate.
 *
 * RUN IT:
 *
 *     node --experimental-strip-types checks/adapter-parity.ts
 *
 * Exit code 0 means every check passed; 1 means at least one failed and the
 * failing assertion is printed.
 *
 * WHY THIS EXISTS
 *
 * `npm run build` (`tsc -b && vite build`) and `npx oxlint --deny-warnings` are
 * the project's only committed gates, and neither one executes a single line of
 * application logic. Inverting the folder-first branch in
 * `src/lib/sources/entryOrder.ts` — so files sort above folders, wrecking AD-22
 * and every tree in the demo — leaves both of them green. This file closes that
 * hole for the walk, which is the part of the app no type can describe.
 *
 * WHY IT LIVES HERE AND NOT UNDER `src/`
 *
 * `tsconfig.app.json` has `include: ["src"]`, so a root-level `checks/`
 * directory is invisible to `tsc -b`; `.oxlintrc.json`'s ignore list keeps
 * oxlint out of it too. It therefore adds no lint or type-check surface, no
 * dependency, no framework, and no `package.json` change. It imports the real
 * modules through relative paths — the same modules the app ships — so it
 * cannot drift into testing a copy.
 *
 * WHAT IT CAN AND CANNOT COVER
 *
 * `showDirectoryPicker` needs transient user activation and opens a native OS
 * dialog, so the pick itself is not driveable here. Everything downstream of a
 * directory handle is: `buildTreeFromDirectory` takes a handle, and
 * `buildTreeFromFileList` takes a `File[]`, so both adapters are exercised
 * against the same synthetic folder and their trees compared node for node.
 *
 * Known, declared divergence (AD-22): `webkitdirectory` reports files only, so
 * an empty subdirectory reaches the fallback adapter as nothing at all and
 * cannot appear in its tree. The parity check compares the two trees with empty
 * folders pruned from the File System Access side, and asserts that the FSA
 * side does render the empty folder — so the blind spot stays declared rather
 * than silently widening.
 */

import { buildTreeFromDirectory } from '../src/lib/sources/fsaSource.ts';
import { buildTreeFromFileList } from '../src/lib/sources/webkitSource.ts';
import { compareTreeNodes, isHiddenEntryName } from '../src/lib/sources/entryOrder.ts';
import { fileKind } from '../src/lib/fileKind.ts';
import type { TreeNode } from '../src/lib/types.ts';
import { appReducer, initialAppState } from '../src/state/appReducer.ts';
import type { AppState } from '../src/state/appReducer.ts';
import type { FolderSource } from '../src/lib/sources/FolderSource.ts';

/* ------------------------------------------------------------------ harness */

let failures = 0;
let checks = 0;

function check(name: string, condition: boolean, detail?: unknown): void {
  checks += 1;
  if (condition) {
    console.log(`  ok   ${name}`);
    return;
  }
  failures += 1;
  console.error(`  FAIL ${name}`);
  if (detail !== undefined) {
    console.error(`       ${typeof detail === 'string' ? detail : JSON.stringify(detail)}`);
  }
}

function equal(name: string, actual: unknown, expected: unknown): void {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  check(name, a === e, a === e ? undefined : `expected ${e}\n       actual   ${a}`);
}

/* ------------------------------------------- the one synthetic folder, twice */

/**
 * The fixture, declared once as plain data and then materialized as both a
 * `FileSystemDirectoryHandle` tree and a flat `webkitdirectory` `FileList`.
 * Declaring it once is the whole point: the two adapters must be fed the same
 * folder or a parity comparison proves nothing.
 *
 * Entry order here is deliberately *wrong* — files before folders, `img10`
 * before `img9`, `zebra` before `Apple` — so a comparator that stops sorting is
 * immediately visible in the output.
 */
type Spec = { [name: string]: Spec | { bytes: number; type: string } };

const FIXTURE: Spec = {
  'zebra.txt': { bytes: 3, type: 'text/plain' },
  '.hidden-dotfile.txt': { bytes: 1, type: 'text/plain' },
  'notes.txt': { bytes: 800, type: 'text/plain' },
  'no-extension-blob': { bytes: 5, type: '' },
  'Apple.txt': { bytes: 1, type: 'text/plain' },
  'plain.png': { bytes: 40, type: 'image/png' },
  '.hidden-dir': { 'inside.txt': { bytes: 1, type: 'text/plain' } },
  nested: {
    'img10.png': { bytes: 12, type: 'image/png' },
    'img9.png': { bytes: 12, type: 'image/png' },
    deep: { 'leaf.txt': { bytes: 2, type: 'text/plain' } },
    '.hidden-nested': { 'buried.txt': { bytes: 1, type: 'text/plain' } },
  },
  'empty-folder': {},
};

function isFileSpec(value: Spec[string]): value is { bytes: number; type: string } {
  return typeof (value as { bytes?: unknown }).bytes === 'number';
}

const LAST_MODIFIED = 1_700_000_000_000;

/** A `FileSystemDirectoryHandle` good enough for the real walk to consume. */
function makeDirectoryHandle(name: string, spec: Spec): FileSystemDirectoryHandle {
  const handle = {
    kind: 'directory' as const,
    name,
    async isSameEntry(other: unknown): Promise<boolean> {
      return other === handle;
    },
    async *values(): AsyncGenerator<unknown> {
      for (const [childName, child] of Object.entries(spec)) {
        yield isFileSpec(child)
          ? {
              kind: 'file' as const,
              name: childName,
              async getFile(): Promise<File> {
                return makeFile(childName, child.bytes, child.type);
              },
            }
          : makeDirectoryHandle(childName, child);
      }
    },
  };
  return handle as unknown as FileSystemDirectoryHandle;
}

function makeFile(name: string, bytes: number, type: string): File {
  return new File([new Uint8Array(bytes)], name, { type, lastModified: LAST_MODIFIED });
}

/** The same folder flattened the way a `webkitdirectory` input reports it. */
function makeFileList(rootName: string, spec: Spec): File[] {
  const files: File[] = [];
  const walk = (node: Spec, prefix: string): void => {
    for (const [childName, child] of Object.entries(node)) {
      const relativePath = `${prefix}/${childName}`;
      if (isFileSpec(child)) {
        const file = makeFile(childName, child.bytes, child.type);
        Object.defineProperty(file, 'webkitRelativePath', { value: relativePath });
        files.push(file);
        continue;
      }
      walk(child, relativePath);
    }
  };
  walk(spec, rootName);
  return files;
}

/* -------------------------------------------------------------- comparisons */

/** A stable, printable rendering of a tree: `kind path name` plus metadata. */
function outline(node: TreeNode, depth = 0): string[] {
  const indent = '  '.repeat(depth);
  if (node.kind === 'folder') {
    const flag = node.unreadable === true ? ' [unreadable]' : '';
    return [
      `${indent}d ${node.path}|${node.name}${flag}`,
      ...node.children.flatMap((child) => outline(child, depth + 1)),
    ];
  }
  return [`${indent}f ${node.path}|${node.name}|${node.meta.size}|${String(node.meta.type)}`];
}

/** AD-22's declared blind spot: drop folders that contain no files at any depth. */
function pruneEmptyFolders(node: TreeNode): TreeNode | undefined {
  if (node.kind === 'file') {
    return node;
  }
  const children = node.children
    .map(pruneEmptyFolders)
    .filter((child): child is TreeNode => child !== undefined);
  if (children.length === 0) {
    return undefined;
  }
  return { ...node, children };
}

function collectPaths(node: TreeNode, into: string[] = []): string[] {
  into.push(node.path);
  if (node.kind === 'folder') {
    for (const child of node.children) {
      collectPaths(child, into);
    }
  }
  return into;
}

/* -------------------------------------------------------------------- checks */

async function main(): Promise<void> {
  console.log('entryOrder — AD-22 ordering rules');

  const folder = (name: string): TreeNode => ({ kind: 'folder', path: name, name, children: [] });
  const file = (name: string): TreeNode => ({
    kind: 'file',
    path: name,
    name,
    meta: { size: 0, type: undefined, lastModified: 0 },
  });

  // The check the brief names: invert the folder-first branch in
  // entryOrder.ts and this is the assertion that goes red.
  check(
    'a folder sorts before a file whose name sorts first alphabetically',
    compareTreeNodes(folder('zzz'), file('aaa')) < 0,
    `compareTreeNodes(folder "zzz", file "aaa") returned ${compareTreeNodes(folder('zzz'), file('aaa'))}, expected < 0`,
  );
  check(
    'a file sorts after a folder whose name sorts last alphabetically',
    compareTreeNodes(file('aaa'), folder('zzz')) > 0,
    `compareTreeNodes(file "aaa", folder "zzz") returned ${compareTreeNodes(file('aaa'), folder('zzz'))}, expected > 0`,
  );

  // The folder names here sort *after* the file names, so a comparator that
  // dropped the kind branch would produce the exact reverse of this.
  const mixed = [file('aaa.txt'), folder('zzz'), file('bbb.txt'), folder('mmm')];
  equal(
    'a mixed sibling list sorts folders first, then files, each alphabetically',
    [...mixed].sort(compareTreeNodes).map((n) => `${n.kind}:${n.name}`),
    ['folder:mmm', 'folder:zzz', 'file:aaa.txt', 'file:bbb.txt'],
  );

  equal(
    'numeric-aware: img9 sorts before img10',
    [file('img10.png'), file('img9.png'), file('img1.png')]
      .sort(compareTreeNodes)
      .map((n) => n.name),
    ['img1.png', 'img9.png', 'img10.png'],
  );
  equal(
    'case-insensitive: Apple sorts before zebra',
    [file('zebra.txt'), file('Apple.txt')].sort(compareTreeNodes).map((n) => n.name),
    ['Apple.txt', 'zebra.txt'],
  );

  // The tie-break must be a total order, or the two adapters can disagree
  // purely because enumeration handed them the same names in a different order.
  const oneWay = [file('README'), file('readme')].sort(compareTreeNodes).map((n) => n.name);
  const otherWay = [file('readme'), file('README')].sort(compareTreeNodes).map((n) => n.name);
  equal('the case tie-break is a total order, independent of input order', oneWay, otherWay);

  equal(
    'dot entries are hidden, ordinary entries are not',
    ['.git', '.DS_Store', 'notes.txt', 'a.b'].map(isHiddenEntryName),
    [true, true, false, false],
  );

  console.log('fileKind — AD-23, the single classifier');
  equal(
    'MIME wins, then the extension fallback, and the v1 image set is closed',
    [
      fileKind(folder('anything')),
      fileKind({ kind: 'file', path: 'a', name: 'a.jpg', meta: { size: 0, type: 'image/jpeg', lastModified: 0 } }),
      fileKind({ kind: 'file', path: 'b', name: 'b.PNG', meta: { size: 0, type: undefined, lastModified: 0 } }),
      fileKind({ kind: 'file', path: 'c', name: 'c.gif', meta: { size: 0, type: 'image/gif', lastModified: 0 } }),
      fileKind({ kind: 'file', path: 'd', name: 'd.webp', meta: { size: 0, type: undefined, lastModified: 0 } }),
      fileKind({ kind: 'file', path: 'e', name: 'e.txt', meta: { size: 0, type: 'text/plain', lastModified: 0 } }),
    ],
    ['folder', 'image', 'image', 'file', 'file', 'file'],
  );

  console.log('adapters — AD-22 parity over one folder');

  const { root: fsaRoot } = await buildTreeFromDirectory(
    makeDirectoryHandle('demo-folder', FIXTURE),
  );
  const built = buildTreeFromFileList(makeFileList('demo-folder', FIXTURE));
  if (built === undefined) {
    check('the fallback adapter built a tree from the FileList', false, 'got undefined');
    finish();
    return;
  }
  const webkitRoot = built.root;

  equal('both adapters name the root from the picked folder', [fsaRoot.name, webkitRoot.name], [
    'demo-folder',
    'demo-folder',
  ]);
  equal('both adapters give the root the empty path (AD-4)', [fsaRoot.path, webkitRoot.path], ['', '']);

  const fsaPaths = collectPaths(fsaRoot);
  check(
    'no path carries a leading slash and none names the root folder (AD-4)',
    fsaPaths.every((p) => !p.startsWith('/')) && !fsaPaths.some((p) => p.startsWith('demo-folder')),
    fsaPaths,
  );

  check(
    'neither adapter admits a dot entry, at any depth',
    ![...fsaPaths, ...collectPaths(webkitRoot)].some((p) =>
      p.split('/').some((segment) => segment !== '' && isHiddenEntryName(segment)),
    ),
    [...fsaPaths, ...collectPaths(webkitRoot)].filter((p) =>
      p.split('/').some((segment) => segment !== '' && isHiddenEntryName(segment)),
    ),
  );

  check(
    'the File System Access adapter renders an empty subfolder',
    fsaPaths.includes('empty-folder'),
    fsaPaths,
  );
  check(
    'the fallback adapter cannot see it — AD-22\'s declared blind spot, unchanged',
    !collectPaths(webkitRoot).includes('empty-folder'),
    collectPaths(webkitRoot),
  );

  const pruned = pruneEmptyFolders(fsaRoot);
  equal(
    'with empty folders pruned, the two adapters produce identical trees',
    pruned === undefined ? ['<empty>'] : outline(pruned),
    outline(webkitRoot),
  );

  // The ordering rules must hold in the assembled trees, not just in the
  // comparator: this is what an inverted branch actually breaks on screen.
  const topNames = webkitRoot.kind === 'folder' ? webkitRoot.children.map((c) => c.name) : [];
  const topKinds = webkitRoot.kind === 'folder' ? webkitRoot.children.map((c) => c.kind) : [];
  equal('the assembled tree lists every folder before every file', topKinds, [
    'folder',
    'file',
    'file',
    'file',
    'file',
    'file',
  ]);
  equal('the assembled tree is ordered as AD-22 specifies', topNames, [
    'nested',
    'Apple.txt',
    'no-extension-blob',
    'notes.txt',
    'plain.png',
    'zebra.txt',
  ]);

  const nested = webkitRoot.kind === 'folder' ? webkitRoot.children[0] : undefined;
  equal(
    'nesting keeps the same rules one level down (folder first, img9 before img10)',
    nested !== undefined && nested.kind === 'folder' ? nested.children.map((c) => c.name) : [],
    ['deep', 'img9.png', 'img10.png'],
  );

  console.log('adapters — AD-14 metadata at the boundary');
  const blob = (webkitRoot.kind === 'folder' ? webkitRoot.children : []).find(
    (c) => c.name === 'no-extension-blob',
  );
  check(
    "an empty File.type normalizes to undefined, not ''",
    blob !== undefined && blob.kind === 'file' && blob.meta.type === undefined,
    blob,
  );
  const notes = (webkitRoot.kind === 'folder' ? webkitRoot.children : []).find(
    (c) => c.name === 'notes.txt',
  );
  equal(
    'size and lastModified travel raw',
    notes !== undefined && notes.kind === 'file'
      ? [notes.meta.size, notes.meta.lastModified]
      : [],
    [800, LAST_MODIFIED],
  );

  console.log('fsaSource — AD-18 the walk never aborts and cycles terminate');

  // A subdirectory whose enumeration throws becomes an empty, unreadable folder
  // and the walk carries on.
  const denied = {
    kind: 'directory' as const,
    name: 'denied',
    async isSameEntry(): Promise<boolean> {
      return false;
    },
    async *values(): AsyncGenerator<unknown> {
      throw new Error('permission lapsed');
    },
  } as unknown as FileSystemDirectoryHandle;
  const withDenied = makeDirectoryHandle('r', { keep: { 'a.txt': { bytes: 1, type: 'text/plain' } } });
  const patched = {
    ...withDenied,
    async *values(): AsyncGenerator<unknown> {
      for await (const entry of withDenied.values()) {
        yield entry;
      }
      yield denied;
    },
  } as unknown as FileSystemDirectoryHandle;
  const deniedResult = await buildTreeFromDirectory(patched);
  const deniedNode =
    deniedResult.root.kind === 'folder'
      ? deniedResult.root.children.find((c) => c.name === 'denied')
      : undefined;
  check(
    'an unreadable subdirectory is an empty folder flagged unreadable, and the walk continues',
    deniedNode !== undefined &&
      deniedNode.kind === 'folder' &&
      deniedNode.unreadable === true &&
      deniedNode.children.length === 0 &&
      deniedResult.root.kind === 'folder' &&
      deniedResult.root.children.length === 2,
    outline(deniedResult.root),
  );

  // A directory that reports itself as its own ancestor is not re-descended.
  let cycleEnumerations = 0;
  const cycle: Record<string, unknown> = {
    kind: 'directory',
    name: 'loop',
    async isSameEntry(other: unknown): Promise<boolean> {
      return other === cycle;
    },
  };
  cycle.values = async function* (): AsyncGenerator<unknown> {
    cycleEnumerations += 1;
    if (cycleEnumerations > 50) {
      throw new Error('cycle did not terminate');
    }
    yield cycle;
    yield {
      kind: 'file',
      name: 'leaf.txt',
      async getFile(): Promise<File> {
        return makeFile('leaf.txt', 1, 'text/plain');
      },
    };
  };
  const cycleResult = await buildTreeFromDirectory(cycle as unknown as FileSystemDirectoryHandle);
  check(
    'a self-referencing directory is enumerated once and terminates',
    cycleEnumerations === 1,
    `enumerated ${cycleEnumerations} times`,
  );
  equal(
    'the cycle repeat is a plain empty folder, not an unreadable one',
    outline(cycleResult.root),
    ['d |loop', '  d loop|loop', '  f leaf.txt|leaf.txt|1|text/plain'],
  );

  console.log('appReducer — spec-image-preview: previewUrl staleness and resets');

  const dummyFolderSource: FolderSource = {
    async getFile(): Promise<File | undefined> {
      return undefined;
    },
    getRoot(): TreeNode {
      return { kind: 'folder', path: '', name: 'root', children: [] };
    },
  };

  const selectedState: AppState = {
    ...initialAppState,
    selectedPath: 'a.png',
    previewUrl: { path: 'a.png', url: 'blob:a' },
  };

  const staleResolved = appReducer(selectedState, {
    type: 'PREVIEW_URL_RESOLVED',
    path: 'b.png',
    url: 'blob:b',
  });
  check(
    'PREVIEW_URL_RESOLVED for a path other than the current selection is a no-op',
    staleResolved === selectedState,
    staleResolved,
  );

  const afterFileSelected = appReducer(selectedState, { type: 'FILE_SELECTED', path: 'b.png' });
  check(
    'FILE_SELECTED resets previewUrl to undefined',
    afterFileSelected.previewUrl === undefined,
    afterFileSelected.previewUrl,
  );

  const afterFolderPicked = appReducer(selectedState, {
    type: 'FOLDER_PICKED',
    token: selectedState.pickToken,
    rootNode: { kind: 'folder', path: '', name: 'new-root', children: [] },
    folderSource: dummyFolderSource,
    usingFallback: false,
  });
  check(
    'FOLDER_PICKED resets previewUrl to undefined',
    afterFolderPicked.previewUrl === undefined,
    afterFolderPicked.previewUrl,
  );

  finish();
}

function finish(): void {
  console.log('');
  if (failures === 0) {
    console.log(`PASS  ${checks} checks`);
    return;
  }
  console.error(`FAIL  ${failures} of ${checks} checks failed`);
  process.exitCode = 1;
}

main().catch((error: unknown) => {
  console.error('the check run itself threw:', error);
  process.exitCode = 1;
});
