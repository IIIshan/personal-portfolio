// ─────────────────────────────────────────────────────────────────────────────
// SIDEBAR FILE TREE STRUCTURE.
// Folder children are derived from PROJECTS / BLOG in content.ts, so adding an
// entry there adds a note to the tree, the router, the graph and the switcher.
// Folders have their own URL: clicking a folder label opens its folder note.
// ─────────────────────────────────────────────────────────────────────────────

import { PROJECTS, BLOG } from './content'

export type TreeIcon = 'user' | 'layers' | 'folder' | 'project' | 'post'

export interface FileNode {
  id: string            // note id (file name without .md, or the folder name)
  label: string         // display name in the sidebar and tabs
  path: string          // URL — folders point at their folder note
  isFolder?: boolean
  defaultOpen?: boolean
  icon: TreeIcon
  children?: FileNode[]
}

const stripMd = (file: string) => file.replace(/\.md$/i, '')

export const FILE_TREE: FileNode[] = [
  { id: 'profile',    label: 'profile.md',    path: '/',      icon: 'user'   },
  { id: 'tech_stack', label: 'tech_stack.md', path: '/stack', icon: 'layers' },
  {
    id: 'projects',
    label: 'projects',
    path: '/projects',
    isFolder: true,
    defaultOpen: true,
    icon: 'folder',
    children: PROJECTS.map((p) => ({
      id: stripMd(p.file),
      label: p.file,
      path: `/projects/${stripMd(p.file)}`,
      icon: 'project' as const,
    })),
  },
  {
    id: 'blog',
    label: 'blog',
    path: '/blog',
    isFolder: true,
    defaultOpen: true,
    icon: 'folder',
    children: BLOG.map((b) => ({
      id: stripMd(b.file),
      label: b.file,
      path: `/blog/${stripMd(b.file)}`,
      icon: 'post' as const,
    })),
  },
]
