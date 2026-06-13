import { useState } from 'react'
import { CSS } from '@dnd-kit/utilities'
import { useSortable } from '@dnd-kit/sortable'
import { CalendarDays, GripVertical, MoreHorizontal, Trash2 } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import type { Project } from '@/types/project'
import type { Tag } from '@/types/tag'
import type { Task } from '@/types/task'
import { formatDueLabel } from '@/utils/date'
import { priorityLabel, priorityTone } from '@/utils/priority'
import { cn } from '@/lib/utils'

interface TaskItemProps {
  task: Task
  selected: boolean
  project?: Project
  tags: Tag[]
  onSelect: () => void
  onToggle: () => void
  onDelete: () => void
  onRename: (title: string) => void
}

export function TaskItem({
  task,
  selected,
  project,
  tags,
  onSelect,
  onToggle,
  onDelete,
  onRename,
}: TaskItemProps) {
  const [editingTitle, setEditingTitle] = useState(task.title)
  const [isEditing, setIsEditing] = useState(false)
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.id })

  const saveTitle = () => {
    const cleanTitle = editingTitle.trim()
    if (cleanTitle && cleanTitle !== task.title) onRename(cleanTitle)
    setEditingTitle(cleanTitle || task.title)
    setIsEditing(false)
  }

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'group flex min-h-[72px] cursor-pointer items-start gap-3 rounded-xl border bg-card px-3 py-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-primary/25 hover:bg-card/95',
        selected && 'border-primary/40 bg-accent/70 shadow-[0_8px_22px_rgba(37,99,235,0.08)]',
        task.completed && 'opacity-60',
        isDragging && 'scale-[0.99] opacity-75',
      )}
      onClick={onSelect}
    >
      <button
        type="button"
        className="mt-2 cursor-grab text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
        {...attributes}
        {...listeners}
        aria-label="拖拽任务"
      >
        <GripVertical aria-hidden="true" />
      </button>
      <Checkbox
        checked={task.completed}
        onCheckedChange={onToggle}
        className="mt-1 rounded-full"
        onClick={(event) => event.stopPropagation()}
        aria-label={task.completed ? '标记为未完成' : '标记为完成'}
      />
      <div className="min-w-0 flex-1">
        {isEditing ? (
          <input
            value={editingTitle}
            autoFocus
            className="w-full rounded-md bg-transparent text-sm font-medium outline-none ring-2 ring-ring/40"
            onChange={(event) => setEditingTitle(event.target.value)}
            onBlur={saveTitle}
            onClick={(event) => event.stopPropagation()}
            onKeyDown={(event) => {
              if (event.key === 'Enter') saveTitle()
              if (event.key === 'Escape') {
                setEditingTitle(task.title)
                setIsEditing(false)
              }
            }}
          />
        ) : (
          <div
            className={cn(
              'truncate text-sm font-medium text-foreground',
              task.completed && 'text-muted-foreground line-through',
            )}
            onDoubleClick={(event) => {
              event.stopPropagation()
              setIsEditing(true)
            }}
          >
            {task.title}
          </div>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <CalendarDays aria-hidden="true" />
            {formatDueLabel(task.dueDate)}
          </span>
          {project ? <span>{project.name}</span> : null}
          {task.priority !== 'none' ? (
            <Badge className={cn('rounded-md border-0 px-1.5 py-0 text-[11px]', priorityTone[task.priority])}>
              {priorityLabel[task.priority]}
            </Badge>
          ) : null}
          {tags.slice(0, 2).map((tag) => (
            <span key={tag.id} className="rounded-md bg-muted px-1.5 py-0.5">
              #{tag.name}
            </span>
          ))}
        </div>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="opacity-0 group-hover:opacity-100"
              onClick={(event) => event.stopPropagation()}
            />
          }
        >
          <MoreHorizontal aria-hidden="true" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuGroup>
            <DropdownMenuItem onClick={onDelete}>
              <Trash2 data-icon="inline-start" />
              删除
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
