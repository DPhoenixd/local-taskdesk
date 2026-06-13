import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  arrayMove,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { EmptyState } from '@/components/common/EmptyState'
import { NewTaskInput } from '@/components/task/NewTaskInput'
import { TaskFilters } from '@/components/task/TaskFilters'
import { TaskItem } from '@/components/task/TaskItem'
import type { Project } from '@/types/project'
import type { Tag } from '@/types/tag'
import type { Task } from '@/types/task'
import { type FilterState, getViewTitle } from '@/utils/filters'

interface TaskListProps {
  filters: FilterState
  tasks: Task[]
  projects: Project[]
  tags: Tag[]
  selectedTaskId?: string
  onFiltersChange: (patch: Partial<FilterState>) => void
  onCreate: (title: string) => Promise<void>
  onSelect: (taskId: string) => void
  onToggle: (task: Task) => void
  onDelete: (taskId: string) => void
  onRename: (taskId: string, title: string) => void
  onReorder: (orderedIds: string[]) => void
}

export function TaskList({
  filters,
  tasks,
  projects,
  tags,
  selectedTaskId,
  onFiltersChange,
  onCreate,
  onSelect,
  onToggle,
  onDelete,
  onRename,
  onReorder,
}: TaskListProps) {
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }))

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const oldIndex = tasks.findIndex((task) => task.id === active.id)
    const newIndex = tasks.findIndex((task) => task.id === over.id)
    if (oldIndex < 0 || newIndex < 0) return
    onReorder(arrayMove(tasks, oldIndex, newIndex).map((task) => task.id))
  }

  return (
    <section className="flex h-screen min-w-0 flex-col px-8 py-6">
      <header className="mb-5 flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-normal">{getViewTitle(filters)}</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            把任务留在手边，而不是让任务打断你。
          </p>
        </div>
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

      <div className="mt-5 min-h-0 flex-1 overflow-y-auto pr-1">
        {tasks.length === 0 ? (
          <div className="h-full rounded-2xl border border-dashed bg-card/40">
            <EmptyState
              title="这里还没有任务"
              description="先写下一件小事，这个视图就会开始运转。"
            />
          </div>
        ) : (
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
            <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
              <div className="flex flex-col gap-2.5">
                {tasks.map((task) => {
                  const project = projects.find((item) => item.id === task.projectId)
                  const taskTags = tags.filter((tag) => task.tagIds.includes(tag.id))
                  return (
                    <TaskItem
                      key={task.id}
                      task={task}
                      selected={task.id === selectedTaskId}
                      project={project}
                      tags={taskTags}
                      onSelect={() => onSelect(task.id)}
                      onToggle={() => onToggle(task)}
                      onDelete={() => onDelete(task.id)}
                      onRename={(title) => onRename(task.id, title)}
                    />
                  )
                })}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>
    </section>
  )
}
