export type TaskPriority = 'none' | 'low' | 'medium' | 'high'

export type KanbanStatus = string

export type MatrixQuadrant = 'do' | 'schedule' | 'delegate' | 'eliminate'

export interface Subtask {
  id: string
  title: string
  completed: boolean
  sortOrder: number
}

export interface RepeatRule {
  frequency?: 'daily' | 'weekly' | 'monthly' | 'custom'
  interval?: number
  byWeekday?: number[]
  until?: string
}

export interface HabitConfig {
  enabled: boolean
  cadence?: 'daily' | 'weekly'
  targetCount?: number
}

export interface PomodoroStats {
  estimate?: number
  completed?: number
  totalFocusMinutes?: number
}

export interface CalendarMeta {
  calendarId?: string
  allDay?: boolean
  durationMinutes?: number
}

export interface Task {
  id: string
  title: string
  description: string
  completed: boolean
  completedAt?: string
  dueDate?: string
  priority: TaskPriority
  projectId?: string
  tagIds: string[]
  subtasks: Subtask[]
  repeatRule?: RepeatRule
  reminderAt?: string
  habitConfig?: HabitConfig
  pomodoroStats?: PomodoroStats
  kanbanStatus: KanbanStatus
  matrixQuadrant?: MatrixQuadrant
  calendarMeta?: CalendarMeta
  createdAt: string
  updatedAt: string
  sortOrder: number
  archived: boolean
}

export type TaskDraft = Pick<Task, 'title'> &
  Partial<
    Pick<Task, 'description' | 'dueDate' | 'priority' | 'projectId' | 'tagIds'>
  >
