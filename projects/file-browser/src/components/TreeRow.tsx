import type { CSSProperties } from 'react'
import { fileKind } from '../lib/fileKind'
import type { TreeNode } from '../lib/types'
import TypeIcon from './TypeIcon'

/**
 * AD-10 — one `role="treeitem"` per entry, carrying `aria-level`, plus
 * `aria-expanded` on folders and `aria-selected` on the selected file. Children
 * hang in a nested `role="group"`, per the WAI-ARIA Treeview pattern.
 *
 * AD-6 — presentational: it reads no store and holds no state. Both callbacks
 * report a path upward and the reducer decides what it means.
 *
 * Story 1.7 (keyboard navigation) was cancelled, so there is deliberately no
 * `tabIndex` and no `onKeyDown` here: the tree is mouse-driven. `focusedPath`
 * and the roving tab stop it would have driven are untouched in the store.
 */

type TreeRowProps = {
  node: TreeNode
  level: number
  expandedPaths: Set<string>
  selectedPath: string | undefined
  onToggle: (path: string) => void
  onSelect: (path: string) => void
}

function TreeRow({ node, level, expandedPaths, selectedPath, onToggle, onSelect }: TreeRowProps) {
  // AD-18 — `kind` is the only folder/file test: never `children`, never the
  // presence of `meta`, never the extension.
  const isFolder = node.kind === 'folder'
  const isExpanded = isFolder && expandedPaths.has(node.path)
  const isSelected = !isFolder && node.path === selectedPath

  // AD-11 — the indent is a depth *count* handed to CSS, which multiplies it by
  // `{spacing.4}`. Computing pixels here would put a spacing literal in a
  // component.
  const rowStyle = { '--tree-depth': level - 1 } as CSSProperties

  const handleClick = () => {
    if (isFolder) {
      // Clicking anywhere on the row toggles: the triangle is not an
      // independently clickable target.
      onToggle(node.path)
      return
    }
    // Re-clicking the selected row is a no-op; the reducer enforces it, so no
    // guard is duplicated here.
    onSelect(node.path)
  }

  return (
    <li
      className="tree-item"
      role="treeitem"
      aria-level={level}
      // AD-18 — an `unreadable` folder is a folder with no children, so it gets
      // an ordinary collapsed row and no special affordance or error copy.
      aria-expanded={isFolder ? isExpanded : undefined}
      // Only the selected file row is marked. Folders are not selectable, so
      // they carry no `aria-selected="false"`.
      aria-selected={isSelected ? true : undefined}
    >
      <div
        className={isSelected ? 'tree-row is-selected' : 'tree-row'}
        style={rowStyle}
        onClick={handleClick}
      >
        {isFolder ? (
          // The triangle is presentational: `aria-expanded` on the row already
          // conveys the state. Visible at rest in `{colors.text-secondary}`, it
          // rotates 90° on expand and does not change colour.
          <svg
            className={isExpanded ? 'disclosure is-expanded' : 'disclosure'}
            viewBox="0 0 10 10"
            aria-hidden="true"
            focusable="false"
          >
            <path d="M3 1.5 7.5 5 3 8.5z" />
          </svg>
        ) : (
          // A file shows no triangle; the gap is held so names line up with
          // their sibling folders.
          <span className="disclosure-spacer" aria-hidden="true" />
        )}

        {/* AD-23 — `fileKind` is the only source of the icon; it is never
            re-derived from `meta.type` or the extension here. */}
        <TypeIcon kind={fileKind(node)} />

        <span className={isFolder ? 'tree-row-name is-folder' : 'tree-row-name'}>{node.name}</span>
      </div>

      {isFolder && isExpanded && node.children.length > 0 && (
        <ul className="tree-group" role="group">
          {/* AD-22 — rendered in the order the adapter supplied. The tree never
              sorts. AD-4 — the path is the React key. */}
          {node.children.map((child) => (
            <TreeRow
              key={child.path}
              node={child}
              level={level + 1}
              expandedPaths={expandedPaths}
              selectedPath={selectedPath}
              onToggle={onToggle}
              onSelect={onSelect}
            />
          ))}
        </ul>
      )}
    </li>
  )
}

export default TreeRow
