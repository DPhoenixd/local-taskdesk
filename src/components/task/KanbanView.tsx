import { useEffect, useState } from 'react'
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { CalendarDays, GripVertical, Pencil, Plus, Trash2, X } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { NewTaskInput } from '@/components/task/NewTaskInput'
import { TaskFilters } from '@/components/task/TaskFilters'
import type { KanbanColumn as KanbanColumnType } from '@/types/kanban'
import type { Project } from '@/types/project'
import type { Tag } from '@/types/tag'
import type { KanbanStatus, Task } from '@/types/task'
import type { FilterState } from '@/utils/filters'
import { formatDueLabel } from '@/utils/date'
import { priorityLabel, priorityTone } from '@/utils/priority'
import { cn } from '@/lib/utils'

interface KanbanViewProps {
  filters: FilterState
  tasks: Task[]
  columns: KanbanColumnType[]
  projects: Project[]
  tags: Tag[]
  selectedTaskId?: string
  onFiltersChange: (patch: Partial<FilterState>) => void
  onCreate: (title: string) => Promise<void>
  onSelect: (taskId: string) => void
  onToggle: (task: Task) => void
  onRenameTask: (taskId: string, title: string) => void
  onMove: (taskId: string, status: KanbanStatus) => void
  onCreateColumn: (name: string) => Promise<string | undefined>
  onRenameColumn: (id: string, name: string) => Promise<void>
  onArchiveColumn: (id: string) => Promise<void>
}

export function KanbanView({
  filters,
  tasks,
  columns,
  projects,
  tags,
  selectedTaskId,
  onFiltersChange,
  onCreate,
  onSelect,
  onToggle,
  onRenameTask,
  onMove,
  onCreateColumn,
  onRenameColumn,
  onArchiveColumn,
}: KanbanViewProps) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))
  const [isCreatingColumn, setIsCreatingColumn] = useState(false)
  const [newColumnName, setNewColumnName] = useState('')
  const grouped = groupTasks(tasks, columns)

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over) return
    const overId = String(over.id)
    const targetStatus =
      columns.find((column) => column.id === overId)?.id ??
      tasks.find((task) => task.id === overId)?.kanbanStatus
    if (targetStatus) onMove(String(active.id), targetStatus)
  }

  const submitColumn = async () => {
    const cleanName = newColumnName.trim()
    if (!cleanName) return
    await onCreateColumn(cleanName)
    setNewColumnName('')
    setIsCreatingColumn(false)
  }

  return (
    <section className="flex h-screen min-w-0 flex-col px-8 py-6">
      <header className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-normal">订单看板</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            用列来表示订单状态，把每日待办和订单跟进放进同一个工作台。
          </p>
        </div>
        <Button type="button" variant="outline" size="sm" onClick={() => setIsCreatingColumn(true)}>
          <Plus data-icon="inline-start" />
          新建状态
        </Button>
      </header>

      <div className="flex flex-col gap-4">
        <TaskFilters
          filters={filters}
          projects={projects}
          tags={tags}
          count={tasks.length}
          onChange={onFiltersChange}
        />
        <NewTaskInput onCreate={onCreate} />
      </div>

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <div className="mt-5 flex min-h-0 flex-1 gap-3 overflow-x-auto pb-2">
          {columns.map((column) => (
            <KanbanColumn
              key={column.id}
              column={column}
              tasks={grouped[column.id] ?? []}
              projects={projects}
              tags={tags}
              selectedTaskId={selectedTaskId}
              onSelect={onSelect}
              onToggle={onToggle}
              onRenameTask={onRenameTask}
              onRenameColumn={onRenameColumn}
              onArchiveColumn={onArchiveColumn}
            />
          ))}
          {isCreatingColumn ? (
            <div className="flex min-h-0 w-[210px] shrink-0 flex-col rounded-2xl border bg-card/70 p-3">
              <div className="flex items-center gap-1">
                <Input
                  value={newColumnName}
                  autoFocus
                  placeholder="状态名称"
                  className="h-8 border-0 bg-transparent px-1 shadow-none focus-visible:ring-0"
                  onChange={(event) => setNewColumnName(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') void submitColumn()
                    if (event.key === 'Escape') {
                      setNewColumnName('')
                      setIsCreatingColumn(false)
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => {
                    setNewColumnName('')
                    setIsCreatingColumn(false)
                  }}
                >
                  <X aria-hidden="true" />
                </Button>
              </div>
              <p className="mt-2 text-xs leading-5 text-muted-foreground">
                回车保存，之后可以拖拽订单到这个状态。
              </p>
            </div>
          ) : null}
        </div>
      </DndContext>
    </section>
  )
}

function KanbanColumn({
  column,
  tasks,
  projects,
  tags,
  selectedTaskId,
  onSelect,
  onToggle,
  onRenameTask,
  onRenameColumn,
  onArchiveColumn,
}: {
  column: KanbanColumnType
  tasks: Task[]
  projects: Project[]
  tags: Tag[]
  selectedTaskId?: string
  onSelect: (taskId: string) => void
  onToggle: (task: Task) => void
  onRenameTask: (taskId: string, title: string) => void
  onRenameColumn: (id: string, name: string) => Promise<void>
  onArchiveColumn: (id: string) => Promise<void>
}) {
  const { setNodeRef, isOver } = useDroppable({ id: column.id })
  const [isEditing, setIsEditing] = useState(false)
  const [name, setName] = useState(column.name)

  const submitRename = async () => {
    const cleanName = name.trim()
    if (!cleanName) {
      setName(column.name)
      setIsEditing(false)
      return
    }
    await onRenameColumn(column.id, cleanName)
    setIsEditing(false)
  }

  return (
    <section
      ref={setNodeRef}
      className={cn(
        'flex min-h-0 w-[210px] shrink-0 flex-col rounded-2xl border p-3 transition-colors',
        isOver && 'ring-2 ring-ring/40',
      )}
      style={{
        borderColor: `${column.color}55`,
        background: `color-mix(in srgb, ${column.color} 7%, transparent)`,
      }}
    >
      <div className="mb-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="size-2.5 rounded-full" style={{ backgroundColor: column.color }} />
            {isEditing ? (
              <Input
                value={name}
                autoFocus
                className="h-7 min-w-0 border-0 bg-transparent px-1 shadow-none focus-visible:ring-0"
                onChange={(event) => setName(event.target.value)}
                onBlur={() => void submitRename()}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') void submitRename()
                  if (event.key === 'Escape') {
                    setName(column.name)
                    setIsEditing(false)
                  }
                }}
              />
            ) : (
              <h2 className="truncate text-sm font-semibold">{column.name}</h2>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Badge variant="secondary" className="rounded-md">
              {tasks.length}
            </Badge>
            {!isEditing ? (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`重命名状态 ${column.name}`}
                  onClick={() => {
                    setName(column.name)
                    setIsEditing(true)
                  }}
                >
                  <Pencil aria-hidden="true" />
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-xs"
                  aria-label={`归档状态 ${column.name}`}
                  disabled={column.id === 'todo'}
                  onClick={() => void onArchiveColumn(column.id)}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </>
            ) : null}
          </div>
        </div>
        <p className="mt-1 text-xs leading-5 text-muted-foreground">{column.description}</p>
      </div>

      <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
          {tasks.length === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed bg-card/35 px-4 text-center text-xs leading-5 text-muted-foreground">
              把订单拖到这里，状态会自动保存。
            </div>
          ) : (
            tasks.map((task) => {
              const project = projects.find((item) => item.id === task.projectId)
              const taskTags = tags.filter((tag) => task.tagIds.includes(tag.id))
              return (
                <KanbanCard
                  key={task.id}
                  task={task}
                  project={project}
                  tags={taskTags}
                  selected={task.id === selectedTaskId}
                  onSelect={() => onSelect(task.id)}
                  onToggle={() => onToggle(task)}
                  onRename={(title) => onRenameTask(task.id, title)}
                />
              )
            })
          )}
        </div>
      </SortableContext>
    </section>
  )
}

function KanbanCard({
  task,
  project,
  tags,
  selected,
  onSelect,
  onToggle,
  onRename,
}: {
  task: Task
  project?: Project
  tags: Tag[]
  selected: boolean
  onSelect: () => void
  onToggle: () => void
  onRename: (title: string) => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.id })
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [title, setTitle] = useState(task.title)

  useEffect(() => {
    if (!isEditingTitle) setTitle(task.title)
  }, [isEditingTitle, task.title])

  const submitTitle = () => {
    const cleanTitle = title.trim()
    if (cleanTitle && cleanTitle !== task.title) onRename(cleanTitle)
    setTitle(cleanTitle || task.title)
    setIsEditingTitle(false)
  }

  return (
    <article
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'group cursor-pointer rounded-xl border bg-card/95 p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-primary/25',
        selected && 'border-primary/40 bg-accent/70',
        task.completed && 'opacity-60',
        isDragging && 'scale-[0.99] opacity-75',
      )}
      onClick={onSelect}
    >
      <div className="flex items-start gap-2">
        <button
          type="button"
          className="mt-1 cursor-grab text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100"
          {...attributes}
          {...listeners}
          aria-label="拖拽卡片"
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
          {isEditingTitle ? (
            <textarea
              value={title}
              autoFocus
              rows={3}
              className="w-full resize-none rounded-lg border bg-background/80 px-2 py-1.5 text-sm font-medium leading-5 outline-none ring-2 ring-ring/40"
              onChange={(event) => setTitle(event.target.value)}
              onClick={(event) => event.stopPropagation()}
              onBlur={submitTitle}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) submitTitle()
                if (event.key === 'Escape') {
                  setTitle(task.title)
                  setIsEditingTitle(false)
                }
              }}
            />
          ) : (
            <button
              type="button"
              className={cn(
                'line-clamp-3 w-full rounded-md text-left text-sm font-medium leading-5 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring/40',
                task.completed && 'text-muted-foreground line-through',
              )}
              onClick={(event) => {
                event.stopPropagation()
                onSelect()
                setIsEditingTitle(true)
              }}
            >
              {task.title}
            </button>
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
      </div>
    </article>
  )
}

function groupTasks(tasks: Task[], columns: KanbanColumnType[]) {
  const knownColumnIds = new Set(columns.map((column) => column.id))
  return columns.reduce(
    (acc, column) => {
      acc[column.id] = tasks.filter((task) =>
        knownColumnIds.has(task.kanbanStatus)
          ? task.kanbanStatus === column.id
          : column.id === 'todo',
      )
      return acc
    },
    {} as Record<string, Task[]>,
  )
}
