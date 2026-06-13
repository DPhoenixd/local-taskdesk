import Dexie, { type Table } from 'dexie'
import type { Project } from '@/types/project'
import type { Tag } from '@/types/tag'
import type { Task } from '@/types/task'
import type { KanbanColumn } from '@/types/kanban'

class TaskDeskDatabase extends Dexie {
  tasks!: Table<Task, string>
  projects!: Table<Project, string>
  tags!: Table<Tag, string>
  kanbanColumns!: Table<KanbanColumn, string>

  constructor() {
    super('taskdesk-local-db')

    this.version(1).stores({
      tasks:
        'id, dueDate, completed, completedAt, projectId, archived, sortOrder, updatedAt, kanbanStatus, *tagIds',
      projects: 'id, name, archived, sortOrder, updatedAt',
      tags: 'id, name, updatedAt',
    })

    this.version(2).stores({
      tasks:
        'id, dueDate, completed, completedAt, projectId, archived, sortOrder, updatedAt, kanbanStatus, *tagIds',
      projects: 'id, name, archived, sortOrder, updatedAt',
      tags: 'id, name, updatedAt',
      kanbanColumns: 'id, name, archived, sortOrder, updatedAt',
    })
  }
}

export const db = new TaskDeskDatabase()

export const createId = () =>
  typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(16).slice(2)}`
