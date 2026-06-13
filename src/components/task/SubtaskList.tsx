import { useState } from 'react'
import { Plus, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import type { Subtask, Task } from '@/types/task'
import { cn } from '@/lib/utils'

interface SubtaskListProps {
  task: Task
  onAdd: (title: string) => Promise<void>
  onUpdate: (subtaskId: string, patch: Partial<Subtask>) => Promise<void>
  onDelete: (subtaskId: string) => Promise<void>
}

export function SubtaskList({ task, onAdd, onUpdate, onDelete }: SubtaskListProps) {
  const [title, setTitle] = useState('')

  const submit = async () => {
    const cleanTitle = title.trim()
    if (!cleanTitle) return
    await onAdd(cleanTitle)
    setTitle('')
  }

  return (
    <div className="flex flex-col gap-2">
      {task.subtasks.map((subtask) => (
        <div key={subtask.id} className="flex items-center gap-2 rounded-lg px-1 py-1">
          <Checkbox
            checked={subtask.completed}
            onCheckedChange={() =>
              void onUpdate(subtask.id, { completed: !subtask.completed })
            }
            aria-label="切换子任务"
          />
          <input
            value={subtask.title}
            onChange={(event) => void onUpdate(subtask.id, { title: event.target.value })}
            className={cn(
              'min-w-0 flex-1 bg-transparent text-sm outline-none',
              subtask.completed && 'text-muted-foreground line-through',
            )}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            onClick={() => void onDelete(subtask.id)}
          >
            <X aria-hidden="true" />
          </Button>
        </div>
      ))}
      <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-2 py-1">
        <Plus className="text-muted-foreground" aria-hidden="true" />
        <Input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') void submit()
            if (event.key === 'Escape') setTitle('')
          }}
          placeholder="添加子任务"
          className="h-8 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
        />
      </div>
    </div>
  )
}
