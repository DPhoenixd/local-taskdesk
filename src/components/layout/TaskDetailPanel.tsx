import { useEffect, useState } from 'react'
import { format, parseISO } from 'date-fns'
import { AlignLeft, CalendarClock, Flag, FolderKanban, Tags, Trash2 } from 'lucide-react'
import { EmptyState } from '@/components/common/EmptyState'
import { SubtaskList } from '@/components/task/SubtaskList'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Calendar } from '@/components/ui/calendar'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Separator } from '@/components/ui/separator'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import type { KanbanColumn } from '@/types/kanban'
import type { Project } from '@/types/project'
import type { Tag } from '@/types/tag'
import type { KanbanStatus, Subtask, Task, TaskPriority } from '@/types/task'
import { formatDueLabel, toDateKey } from '@/utils/date'
import { fallbackKanbanLabel } from '@/utils/kanban'
import { priorityLabel, priorityTone } from '@/utils/priority'
import { cn } from '@/lib/utils'

interface TaskDetailPanelProps {
  task?: Task
  projects: Project[]
  tags: Tag[]
  kanbanColumns: KanbanColumn[]
  onUpdate: (taskId: string, patch: Partial<Task>) => void
  onDelete: (taskId: string) => void
  onAddSubtask: (task: Task, title: string) => Promise<void>
  onUpdateSubtask: (
    task: Task,
    subtaskId: string,
    patch: Partial<Subtask>,
  ) => Promise<void>
  onDeleteSubtask: (task: Task, subtaskId: string) => Promise<void>
}

export function TaskDetailPanel({
  task,
  projects,
  tags,
  kanbanColumns,
  onUpdate,
  onDelete,
  onAddSubtask,
  onUpdateSubtask,
  onDeleteSubtask,
}: TaskDetailPanelProps) {
  const [isNotesOpen, setIsNotesOpen] = useState(false)
  const [notesDraft, setNotesDraft] = useState('')

  useEffect(() => {
    if (task) setNotesDraft(task.description)
  }, [task?.description, task?.id])

  if (!task) {
    return (
      <aside className="h-screen border-l bg-card/45">
        <EmptyState
          title="选择一个任务"
          description="标题、备注、日期、标签和子任务会显示在这里。"
        />
      </aside>
    )
  }

  const selectedDate = task.dueDate ? parseISO(task.dueDate) : undefined
  const taskTags = tags.filter((tag) => task.tagIds.includes(tag.id))
  const selectedProject = projects.find((project) => project.id === task.projectId)

  return (
    <aside className="flex h-screen flex-col border-l bg-card/70">
      <div className="flex items-center justify-between border-b px-5 py-4">
        <div>
          <div className="text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
            任务详情
          </div>
          <div className="mt-1 text-sm text-muted-foreground">{formatDueLabel(task.dueDate)}</div>
        </div>
        <Button type="button" variant="destructive" size="sm" onClick={() => onDelete(task.id)}>
          <Trash2 data-icon="inline-start" />
          删除
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
        <input
          value={task.title}
          onChange={(event) => onUpdate(task.id, { title: event.target.value })}
          className={cn(
            'w-full bg-transparent text-xl font-semibold leading-7 outline-none',
            task.completed && 'text-muted-foreground line-through',
          )}
        />

        <button
          type="button"
          className="mt-4 flex w-full flex-col gap-2 rounded-xl border bg-background/70 px-3 py-3 text-left transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40"
          onClick={() => {
            setNotesDraft(task.description)
            setIsNotesOpen(true)
          }}
        >
          <span className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <AlignLeft aria-hidden="true" />
            备注
          </span>
          <span
            className={cn(
              'line-clamp-5 whitespace-pre-wrap text-sm leading-6',
              !task.description && 'text-muted-foreground',
            )}
          >
            {task.description || '点击打开大窗口编辑备注，中文输入更舒服。'}
          </span>
        </button>

        <Dialog open={isNotesOpen} onOpenChange={setIsNotesOpen}>
          <DialogContent className="sm:max-w-2xl">
            <DialogHeader>
              <DialogTitle>编辑备注</DialogTitle>
              <DialogDescription>
                这里会给中文输入法留出足够空间，适合编辑较长的订单说明。
              </DialogDescription>
            </DialogHeader>
            <Textarea
              value={notesDraft}
              autoFocus
              onChange={(event) => setNotesDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
                  onUpdate(task.id, { description: notesDraft })
                  setIsNotesOpen(false)
                }
              }}
              placeholder="添加备注"
              className="min-h-[360px] resize-y rounded-xl bg-background/80 p-4 text-base leading-7"
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsNotesOpen(false)}>
                取消
              </Button>
              <Button
                type="button"
                onClick={() => {
                  onUpdate(task.id, { description: notesDraft })
                  setIsNotesOpen(false)
                }}
              >
                保存备注
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <div className="mt-5 flex flex-col gap-4">
          <DetailRow icon={CalendarClock} label="截止日期">
            <Popover>
              <PopoverTrigger
                render={
                  <Button type="button" variant="outline" size="sm" className="justify-start" />
                }
              >
                {selectedDate ? format(selectedDate, 'yyyy-MM-dd') : '设置日期'}
              </PopoverTrigger>
              <PopoverContent align="end" className="w-auto p-2">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => onUpdate(task.id, { dueDate: date ? toDateKey(date) : undefined })}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="w-full"
                  onClick={() => onUpdate(task.id, { dueDate: undefined })}
                >
                  清除日期
                </Button>
              </PopoverContent>
            </Popover>
          </DetailRow>

          <DetailRow icon={Flag} label="优先级">
            <Select
              value={task.priority}
              onValueChange={(priority) => {
                if (priority) onUpdate(task.id, { priority: priority as TaskPriority })
              }}
            >
              <SelectTrigger size="sm" className="bg-background">
                <SelectValue>
                  <span>{priorityLabel[task.priority]}</span>
                </SelectValue>
              </SelectTrigger>
              <SelectContent align="end">
                <SelectGroup>
                  {Object.entries(priorityLabel).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </DetailRow>

          <DetailRow icon={FolderKanban} label="项目">
            <Select
              value={task.projectId ?? 'none'}
              onValueChange={(projectId) => {
                if (projectId) {
                  onUpdate(task.id, {
                    projectId: projectId === 'none' ? undefined : projectId,
                  })
                }
              }}
            >
              <SelectTrigger size="sm" className="bg-background">
                <SelectValue placeholder="项目">
                  <span className="max-w-36 truncate">
                    {selectedProject?.name ?? '无项目'}
                  </span>
                </SelectValue>
              </SelectTrigger>
              <SelectContent align="end">
                <SelectGroup>
                  <SelectItem value="none">无项目</SelectItem>
                  {projects.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </DetailRow>

          <DetailRow icon={Tags} label="标签">
            <div className="flex flex-wrap justify-end gap-1.5">
              {tags.map((tag) => {
                const active = task.tagIds.includes(tag.id)
                return (
                  <button
                    key={tag.id}
                    type="button"
                    className={cn(
                      'rounded-md border px-2 py-1 text-xs transition-colors',
                      active
                        ? 'border-primary/30 bg-accent text-accent-foreground'
                        : 'bg-background text-muted-foreground hover:text-foreground',
                    )}
                    onClick={() =>
                      onUpdate(task.id, {
                        tagIds: active
                          ? task.tagIds.filter((tagId) => tagId !== tag.id)
                          : [...task.tagIds, tag.id],
                      })
                    }
                  >
                    #{tag.name}
                  </button>
                )
              })}
            </div>
          </DetailRow>

          <DetailRow icon={FolderKanban} label="看板状态">
            <Select
              value={task.kanbanStatus}
              onValueChange={(kanbanStatus) => {
                if (kanbanStatus) {
                  onUpdate(task.id, {
                    kanbanStatus: kanbanStatus as KanbanStatus,
                    completed: kanbanStatus === 'done',
                    completedAt:
                      kanbanStatus === 'done' ? new Date().toISOString() : undefined,
                  })
                }
              }}
            >
              <SelectTrigger size="sm" className="bg-background">
                <SelectValue>
                  <span>{fallbackKanbanLabel(task.kanbanStatus, kanbanColumns)}</span>
                </SelectValue>
              </SelectTrigger>
              <SelectContent align="end">
                <SelectGroup>
                  {kanbanColumns.map((status) => (
                    <SelectItem key={status.id} value={status.id}>
                      {status.name}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </DetailRow>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          <Badge className={cn('rounded-md border-0', priorityTone[task.priority])}>
            {priorityLabel[task.priority]}
          </Badge>
          {taskTags.map((tag) => (
            <Badge key={tag.id} variant="secondary" className="rounded-md">
              #{tag.name}
            </Badge>
          ))}
        </div>

        <Separator className="my-5" />

        <section>
          <h2 className="mb-3 text-sm font-semibold">子任务</h2>
          <SubtaskList
            task={task}
            onAdd={(title) => onAddSubtask(task, title)}
            onUpdate={(subtaskId, patch) => onUpdateSubtask(task, subtaskId, patch)}
            onDelete={(subtaskId) => onDeleteSubtask(task, subtaskId)}
          />
        </section>

        <Separator className="my-5" />

        <section className="grid grid-cols-2 gap-3 text-xs text-muted-foreground">
          <Meta label="重复" value={task.repeatRule?.frequency ?? '未设置'} />
          <Meta label="提醒" value={task.reminderAt ?? '未设置'} />
          <Meta label="习惯" value={task.habitConfig?.enabled ? '已启用' : '预留'} />
          <Meta
            label="番茄钟"
            value={`${task.pomodoroStats?.completed ?? 0}/${task.pomodoroStats?.estimate ?? 0}`}
          />
          <Meta label="看板" value={fallbackKanbanLabel(task.kanbanStatus, kanbanColumns)} />
          <Meta label="归档" value={task.archived ? '是' : '否'} />
        </section>
      </div>
    </aside>
  )
}

function DetailRow({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof CalendarClock
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Icon aria-hidden="true" />
        <span>{label}</span>
      </div>
      {children}
    </div>
  )
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted/60 px-3 py-2">
      <div>{label}</div>
      <div className="mt-1 truncate font-medium text-foreground">{value}</div>
    </div>
  )
}
