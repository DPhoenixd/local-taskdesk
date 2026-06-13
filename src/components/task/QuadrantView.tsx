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
import { CalendarDays, GripVertical } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { NewTaskInput } from '@/components/task/NewTaskInput'
import { TaskFilters } from '@/components/task/TaskFilters'
import type { Project } from '@/types/project'
import type { Tag } from '@/types/tag'
import type { MatrixQuadrant, Task } from '@/types/task'
import type { FilterState } from '@/utils/filters'
import { formatDueLabel, isWithinNextSevenDays, todayKey } from '@/utils/date'
import { priorityLabel, priorityTone } from '@/utils/priority'
import { cn } from '@/lib/utils'

interface QuadrantViewProps {
  filters: FilterState
  tasks: Task[]
  projects: Project[]
  tags: Tag[]
  selectedTaskId?: string
  onFiltersChange: (patch: Partial<FilterState>) => void
  onCreate: (title: string) => Promise<void>
  onSelect: (taskId: string) => void
  onToggle: (task: Task) => void
  onMove: (taskId: string, quadrant: MatrixQuadrant) => void
}

const quadrants: Array<{
  id: MatrixQuadrant
  title: string
  subtitle: string
  tone: string
}> = [
  {
    id: 'do',
    title: '马上做',
    subtitle: '重要且紧急',
    tone: 'border-rose-200/80 bg-rose-50/50 dark:border-rose-500/20 dark:bg-rose-500/8',
  },
  {
    id: 'schedule',
    title: '计划做',
    subtitle: '重要但不紧急',
    tone: 'border-blue-200/80 bg-blue-50/50 dark:border-blue-500/20 dark:bg-blue-500/8',
  },
  {
    id: 'delegate',
    title: '委派或等待',
    subtitle: '紧急但不重要',
    tone: 'border-amber-200/80 bg-amber-50/50 dark:border-amber-500/20 dark:bg-amber-500/8',
  },
  {
    id: 'eliminate',
    title: '减少或删除',
    subtitle: '不重要也不紧急',
    tone: 'border-zinc-200/80 bg-zinc-50/60 dark:border-zinc-500/20 dark:bg-zinc-500/8',
  },
]

export function QuadrantView({
  filters,
  tasks,
  projects,
  tags,
  selectedTaskId,
  onFiltersChange,
  onCreate,
  onSelect,
  onToggle,
  onMove,
}: QuadrantViewProps) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))
  const grouped = groupTasks(tasks)

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over) return
    const overId = String(over.id)
    const targetQuadrant =
      quadrants.find((quadrant) => quadrant.id === overId)?.id ??
      getTaskQuadrant(tasks.find((task) => task.id === overId))
    if (targetQuadrant) onMove(String(active.id), targetQuadrant)
  }

  return (
    <section className="flex h-screen min-w-0 flex-col px-8 py-6">
      <header className="mb-5">
        <h1 className="text-2xl font-semibold tracking-normal">四象限</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          用“重要 / 紧急”两个维度快速决定先做什么、安排什么、等待什么。
        </p>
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
        <div className="mt-5 grid min-h-0 flex-1 grid-cols-2 gap-3 overflow-hidden">
          {quadrants.map((quadrant) => (
            <QuadrantColumn
              key={quadrant.id}
              quadrant={quadrant}
              tasks={grouped[quadrant.id]}
              projects={projects}
              tags={tags}
              selectedTaskId={selectedTaskId}
              onSelect={onSelect}
              onToggle={onToggle}
            />
          ))}
        </div>
      </DndContext>
    </section>
  )
}

function QuadrantColumn({
  quadrant,
  tasks,
  projects,
  tags,
  selectedTaskId,
  onSelect,
  onToggle,
}: {
  quadrant: (typeof quadrants)[number]
  tasks: Task[]
  projects: Project[]
  tags: Tag[]
  selectedTaskId?: string
  onSelect: (taskId: string) => void
  onToggle: (task: Task) => void
}) {
  const { setNodeRef, isOver } = useDroppable({ id: quadrant.id })

  return (
    <section
      ref={setNodeRef}
      className={cn(
        'flex min-h-0 flex-col rounded-2xl border p-3 transition-colors',
        quadrant.tone,
        isOver && 'ring-2 ring-ring/40',
      )}
    >
      <div className="mb-3 flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold">{quadrant.title}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">{quadrant.subtitle}</p>
        </div>
        <Badge variant="secondary" className="rounded-md">
          {tasks.length}
        </Badge>
      </div>

      <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
          {tasks.length === 0 ? (
            <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed bg-card/35 px-5 text-center text-xs leading-5 text-muted-foreground">
              拖入任务，或在列表中调整它的重要性与紧急性。
            </div>
          ) : (
            tasks.map((task) => {
              const project = projects.find((item) => item.id === task.projectId)
              const taskTags = tags.filter((tag) => task.tagIds.includes(tag.id))
              return (
                <MatrixTaskCard
                  key={task.id}
                  task={task}
                  project={project}
                  tags={taskTags}
                  selected={task.id === selectedTaskId}
                  onSelect={() => onSelect(task.id)}
                  onToggle={() => onToggle(task)}
                />
              )
            })
          )}
        </div>
      </SortableContext>
    </section>
  )
}

function MatrixTaskCard({
  task,
  project,
  tags,
  selected,
  onSelect,
  onToggle,
}: {
  task: Task
  project?: Project
  tags: Tag[]
  selected: boolean
  onSelect: () => void
  onToggle: () => void
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: task.id })

  return (
    <article
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        'group cursor-pointer rounded-xl border bg-card/90 p-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-primary/25',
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
          <div
            className={cn(
              'line-clamp-2 text-sm font-medium leading-5',
              task.completed && 'text-muted-foreground line-through',
            )}
          >
            {task.title}
          </div>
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
            {tags.slice(0, 1).map((tag) => (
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

function groupTasks(tasks: Task[]) {
  return quadrants.reduce(
    (acc, quadrant) => {
      acc[quadrant.id] = tasks.filter((task) => getTaskQuadrant(task) === quadrant.id)
      return acc
    },
    {} as Record<MatrixQuadrant, Task[]>,
  )
}

function getTaskQuadrant(task?: Task): MatrixQuadrant | undefined {
  if (!task) return undefined
  if (task.matrixQuadrant) return task.matrixQuadrant
  const urgent = task.dueDate === todayKey() || isWithinNextSevenDays(task.dueDate)
  const important = task.priority === 'high' || task.priority === 'medium'
  if (important && urgent) return 'do'
  if (important) return 'schedule'
  if (urgent) return 'delegate'
  return 'eliminate'
}
