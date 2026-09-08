import type { TreeNode } from '../lib/types'
import EmptyState from './EmptyState'
import TreeRow from './TreeRow'

/**
 * AD-10 — the `role="tree"` container.
 *
 * AD-22 — `rootNode` is **not** rendered as a row: its children are the level-1
 * `treeitem`s, and its name is the toolbar label instead.
 *
 * AD-10 — when the picked folder holds zero entries, **no `role="tree"` element
 * is rendered at all**: the sidebar shows the empty-state copy instead.
 *
 * AD-6 — presentational. It reads no store and computes nothing but the level-1
 * list; every click leaves as a path.
 */

type SidebarTreeProps = {
  rootNode: TreeNode
  expandedPaths: Set<string>
  selectedPath: string | undefined
  onToggle: (path: string) => void
  onSelect: (path: string) => void
}

const EMPTY_FOLDER_MESSAGE = 'This folder is empty.'

function SidebarTree({
  rootNode,
  expandedPaths,
  selectedPath,
  onToggle,
  onSelect,
}: SidebarTreeProps) {
  // AD-18 — a root that is somehow not a folder, or a folder with no entries,
  // takes the empty-state branch and renders no tree.
  const children = rootNode.kind === 'folder' ? rootNode.children : []
  if (children.length === 0) {
    return <EmptyState message={EMPTY_FOLDER_MESSAGE} />
  }

  return (
    <ul className="tree" role="tree" aria-label="Folder tree">
      {children.map((child) => (
        <TreeRow
          key={child.path}
          node={child}
          level={1}
          expandedPaths={expandedPaths}
          selectedPath={selectedPath}
          onToggle={onToggle}
          onSelect={onSelect}
        />
      ))}
    </ul>
  )
}

export default SidebarTree
