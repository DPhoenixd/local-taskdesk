import type { ReactNode } from 'react'
import { Sidebar } from '@/components/layout/Sidebar'
import type { Project } from '@/types/project'
import type { Tag } from '@/types/tag'
import type { FilterState } from '@/utils/filters'

interface MainLayoutProps {
  filters: FilterState
  projects: Project[]
  tags: Tag[]
  theme: 'light' | 'dark'
  list: ReactNode
  detail: ReactNode
  onThemeToggle: () => void
  onNavigate: (next: Partial<FilterState>) => void
  onCreateProject: (name: string) => Promise<string | undefined>
  onRenameProject: (id: string, name: string) => Promise<void>
  onArchiveProject: (id: string) => Promise<void>
  onCreateTag: (name: string) => Promise<string | undefined>
  onRenameTag: (id: string, name: string) => Promise<void>
  onDeleteTag: (id: string) => Promise<void>
}

export function MainLayout({
  filters,
  projects,
  tags,
  theme,
  list,
  detail,
  onThemeToggle,
  onNavigate,
  onCreateProject,
  onRenameProject,
  onArchiveProject,
  onCreateTag,
  onRenameTag,
  onDeleteTag,
}: MainLayoutProps) {
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar
        filters={filters}
        projects={projects}
        tags={tags}
        theme={theme}
        onThemeToggle={onThemeToggle}
        onNavigate={onNavigate}
        onCreateProject={onCreateProject}
        onRenameProject={onRenameProject}
        onArchiveProject={onArchiveProject}
        onCreateTag={onCreateTag}
        onRenameTag={onRenameTag}
        onDeleteTag={onDeleteTag}
      />
      <main className="grid min-h-screen flex-1 grid-cols-[minmax(520px,1fr)_390px]">
        {list}
        {detail}
      </main>
    </div>
  )
}
