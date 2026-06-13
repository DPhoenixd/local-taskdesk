import type { TaskPriority } from '@/types/task'

export const priorityLabel: Record<TaskPriority, string> = {
  none: '无优先级',
  low: '低',
  medium: '中',
  high: '高',
}

export const priorityTone: Record<TaskPriority, string> = {
  none: 'bg-muted text-muted-foreground',
  low: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
  medium: 'bg-amber-500/12 text-amber-700 dark:text-amber-300',
  high: 'bg-rose-500/12 text-rose-700 dark:text-rose-300',
}
