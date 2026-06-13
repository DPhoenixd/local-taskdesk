import { useState } from 'react'
import {
  Archive,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Grid2X2,
  Hash,
  Inbox,
  ListTodo,
  PanelsTopLeft,
  Pencil,
  Plus,
  Settings,
  SunMedium,
  Trash2,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { ThemeToggle } from '@/components/common/ThemeToggle'
import type { Project } from '@/types/project'
import type { Tag } from '@/types/tag'
import type { FilterState, NavView } from '@/utils/filters'
import { cn } from '@/lib/utils'

interface SidebarProps {
  filters: FilterState
  projects: Project[]
  tags: Tag[]
  theme: 'light' | 'dark'
  onThemeToggle: () => void
  onNavigate: (next: Partial<FilterState>) => void
  onCreateProject: (name: string) => Promise<string | undefined>
  onRenameProject: (id: string, name: string) => Promise<void>
  onArchiveProject: (id: string) => Promise<void>
  onCreateTag: (name: string) => Promise<string | undefined>
  onRenameTag: (id: string, name: string) => Promise<void>
  onDeleteTag: (id: string) => Promise<void>
}

const primaryNav: Array<{ id: NavView; label: string; icon: typeof Inbox }> = [
  { id: 'inbox', label: '收件箱', icon: Inbox },
  { id: 'today', label: '今天', icon: SunMedium },
  { id: 'tomorrow', label: '明天', icon: Calendar },
  { id: 'next7', label: '未来 7 天', icon: Archive },
  { id: 'completed', label: '已完成', icon: CheckCircle2 },
  { id: 'matrix', label: '四象限', icon: Grid2X2 },
  { id: 'kanban', label: '订单看板', icon: PanelsTopLeft },
]

export function Sidebar({
  filters,
  projects,
  tags,
  theme,
  onThemeToggle,
  onNavigate,
  onCreateProject,
  onRenameProject,
  onArchiveProject,
  onCreateTag,
  onRenameTag,
  onDeleteTag,
}: SidebarProps) {
  const [creating, setCreating] = useState<'project' | 'tag' | null>(null)
  const [draftName, setDraftName] = useState('')
  const [editingProjectId, setEditingProjectId] = useState<string | null>(null)
  const [editingTagId, setEditingTagId] = useState<string | null>(null)
  const [editingName, setEditingName] = useState('')

  const submitCreate = async () => {
    const cleanName = draftName.trim()
    if (!creating || !cleanName) return

    const kind = creating
    const id =
      kind === 'project'
        ? await onCreateProject(cleanName)
        : await onCreateTag(cleanName)

    setDraftName('')
    setCreating(null)

    if (id) {
      onNavigate(
        kind === 'project'
          ? { nav: 'project', projectId: id, tagId: undefined, project: id }
          : { nav: 'tag', tagId: id, projectId: undefined, tag: id },
      )
    }
  }

  const cancelCreate = () => {
    setDraftName('')
    setCreating(null)
  }

  const beginProjectEdit = (project: Project) => {
    setEditingProjectId(project.id)
    setEditingTagId(null)
    setEditingName(project.name)
  }

  const beginTagEdit = (tag: Tag) => {
    setEditingTagId(tag.id)
    setEditingProjectId(null)
    setEditingName(tag.name)
  }

  const submitEdit = async () => {
    const cleanName = editingName.trim()
    if (!cleanName) return
    if (editingProjectId) await onRenameProject(editingProjectId, cleanName)
    if (editingTagId) await onRenameTag(editingTagId, cleanName)
    setEditingProjectId(null)
    setEditingTagId(null)
    setEditingName('')
  }

  const cancelEdit = () => {
    setEditingProjectId(null)
    setEditingTagId(null)
    setEditingName('')
  }

  return (
    <aside className="flex h-screen w-[252px] shrink-0 flex-col border-r bg-sidebar px-3 py-4 text-sidebar-foreground">
      <div className="mb-5 flex items-center gap-3 px-2">
        <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <ListTodo aria-hidden="true" />
        </div>
        <div>
          <div className="text-sm font-semibold">清单桌面</div>
          <div className="text-xs text-muted-foreground">本地优先</div>
        </div>
      </div>

      <nav className="flex flex-col gap-1">
        {primaryNav.map((item) => (
          <SidebarButton
            key={item.id}
            active={filters.nav === item.id}
            icon={item.icon}
            label={item.label}
            onClick={() =>
              onNavigate({
                nav: item.id,
                projectId: undefined,
                tagId: undefined,
              })
            }
          />
        ))}
      </nav>

      <Separator className="my-4" />

      <SectionHeader
        title="项目"
        addLabel="新建项目"
        onAdd={() => {
          setCreating('project')
          setDraftName('')
        }}
      />
      <nav className="flex flex-col gap-1">
        {creating === 'project' ? (
          <CreateRow
            value={draftName}
            placeholder="新建项目"
            onChange={setDraftName}
            onSubmit={submitCreate}
            onCancel={cancelCreate}
          />
        ) : null}
        {projects.map((project) => (
          <div
            key={project.id}
            className={cn(
              'group flex h-8 items-center gap-1 rounded-lg px-2 text-left text-sm transition-colors hover:bg-sidebar-accent',
              filters.nav === 'project' &&
                filters.projectId === project.id &&
                'bg-sidebar-accent text-sidebar-accent-foreground',
            )}
          >
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: project.color }}
            />
            {editingProjectId === project.id ? (
              <InlineEdit
                value={editingName}
                onChange={setEditingName}
                onSubmit={submitEdit}
                onCancel={cancelEdit}
              />
            ) : (
              <>
                <button
                  type="button"
                  className="min-w-0 flex-1 truncate text-left"
                  onClick={() =>
                    onNavigate({
                      nav: 'project',
                      projectId: project.id,
                      tagId: undefined,
                      project: project.id,
                    })
                  }
                  onDoubleClick={() => beginProjectEdit(project)}
                >
                  {project.name}
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`重命名项目 ${project.name}`}
                  className="opacity-0 group-hover:opacity-100"
                  onClick={() => beginProjectEdit(project)}
                >
                  <Pencil aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`归档项目 ${project.name}`}
                  className="opacity-0 group-hover:opacity-100"
                  onClick={() => void onArchiveProject(project.id)}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
                <ChevronRight className="text-muted-foreground" aria-hidden="true" />
              </>
            )}
          </div>
        ))}
      </nav>

      <Separator className="my-4" />

      <SectionHeader
        title="标签"
        addLabel="新建标签"
        onAdd={() => {
          setCreating('tag')
          setDraftName('')
        }}
      />
      <nav className="flex flex-col gap-1">
        {creating === 'tag' ? (
          <CreateRow
            value={draftName}
            placeholder="新建标签"
            onChange={setDraftName}
            onSubmit={submitCreate}
            onCancel={cancelCreate}
          />
        ) : null}
        {tags.map((tag) => (
          <div
            key={tag.id}
            className={cn(
              'group flex h-8 items-center gap-1 rounded-lg px-2 text-left text-sm transition-colors hover:bg-sidebar-accent',
              filters.nav === 'tag' &&
                filters.tagId === tag.id &&
                'bg-sidebar-accent text-sidebar-accent-foreground',
            )}
          >
            <Hash className="text-muted-foreground" aria-hidden="true" />
            {editingTagId === tag.id ? (
              <InlineEdit
                value={editingName}
                onChange={setEditingName}
                onSubmit={submitEdit}
                onCancel={cancelEdit}
              />
            ) : (
              <>
                <button
                  type="button"
                  className="min-w-0 flex-1 truncate text-left"
                  onClick={() =>
                    onNavigate({
                      nav: 'tag',
                      tagId: tag.id,
                      projectId: undefined,
                      tag: tag.id,
                    })
                  }
                  onDoubleClick={() => beginTagEdit(tag)}
                >
                  {tag.name}
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`重命名标签 ${tag.name}`}
                  className="opacity-0 group-hover:opacity-100"
                  onClick={() => beginTagEdit(tag)}
                >
                  <Pencil aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`删除标签 ${tag.name}`}
                  className="opacity-0 group-hover:opacity-100"
                  onClick={() => void onDeleteTag(tag.id)}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </>
            )}
          </div>
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-1">
        <SidebarButton
          active={filters.nav === 'settings'}
          icon={Settings}
          label="设置"
          onClick={() => onNavigate({ nav: 'settings' })}
        />
        <ThemeToggle theme={theme} onToggle={onThemeToggle} />
      </div>
    </aside>
  )
}

function SectionHeader({
  title,
  addLabel,
  onAdd,
}: {
  title: string
  addLabel: string
  onAdd: () => void
}) {
  return (
    <div className="mb-2 flex items-center justify-between px-2">
      <div className="text-xs font-medium text-muted-foreground">{title}</div>
      <Button type="button" variant="ghost" size="icon-xs" aria-label={addLabel} onClick={onAdd}>
        <Plus aria-hidden="true" />
      </Button>
    </div>
  )
}

function CreateRow({
  value,
  placeholder,
  onChange,
  onSubmit,
  onCancel,
}: {
  value: string
  placeholder: string
  onChange: (value: string) => void
  onSubmit: () => Promise<void>
  onCancel: () => void
}) {
  return (
    <div className="flex h-8 items-center gap-1 rounded-lg bg-sidebar-accent px-1">
      <Input
        value={value}
        autoFocus
        placeholder={placeholder}
        className="h-7 min-w-0 border-0 bg-transparent px-2 shadow-none focus-visible:ring-0"
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') void onSubmit()
          if (event.key === 'Escape') onCancel()
        }}
      />
      <Button type="button" variant="ghost" size="icon-xs" onClick={onCancel}>
        <X aria-hidden="true" />
      </Button>
    </div>
  )
}

function InlineEdit({
  value,
  onChange,
  onSubmit,
  onCancel,
}: {
  value: string
  onChange: (value: string) => void
  onSubmit: () => Promise<void>
  onCancel: () => void
}) {
  return (
    <Input
      value={value}
      autoFocus
      className="h-7 min-w-0 flex-1 border-0 bg-transparent px-1 shadow-none focus-visible:ring-0"
      onChange={(event) => onChange(event.target.value)}
      onBlur={() => void onSubmit()}
      onKeyDown={(event) => {
        if (event.key === 'Enter') void onSubmit()
        if (event.key === 'Escape') onCancel()
      }}
    />
  )
}

function SidebarButton({
  active,
  icon: Icon,
  label,
  onClick,
}: {
  active: boolean
  icon: typeof Inbox
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      className={cn(
        'flex h-9 items-center gap-2 rounded-lg px-2 text-left text-sm transition-colors hover:bg-sidebar-accent',
        active && 'bg-sidebar-accent text-sidebar-accent-foreground shadow-sm',
      )}
      onClick={onClick}
    >
      <Icon className="text-muted-foreground" aria-hidden="true" />
      <span>{label}</span>
    </button>
  )
}
