import { useLiveQuery } from 'dexie-react-hooks'
import { createId, db } from '@/db/dexie'
import type { Subtask, Task, TaskDraft } from '@/types/task'
import { todayKey, tomorrowKey } from '@/utils/date'

const now = () => new Date().toISOString()

let seedPromise: Promise<void> | undefined

export const seedTasks = async () => {
  if (seedPromise) return seedPromise
  seedPromise = seedTasksOnce()
  return seedPromise
}

const seedTasksOnce = async () => {
  await repairDuplicateStarterTasks()
  if ((await db.tasks.count()) > 0) return
  const projects = await db.projects.toArray()
  const tags = await db.tags.toArray()
  const personal = projects.find((project) => project.name === '个人')
  const work = projects.find((project) => project.name === '工作')
  const deepWork = tags.find((tag) => tag.name === '深度工作')
  const waiting = tags.find((tag) => tag.name === '等待中')
  const timestamp = now()

  await db.tasks.bulkAdd([
    makeTask({
      title: '用 15 分钟梳理本周待办',
      description: '保持轻量：只选三个真正重要的结果。',
      dueDate: todayKey(),
      priority: 'high',
      projectId: personal?.id,
      tagIds: deepWork ? [deepWork.id] : [],
      matrixQuadrant: 'do',
      kanbanStatus: 'todo',
      sortOrder: 10,
      timestamp,
    }),
    makeTask({
      title: '整理本地优先存储的产品笔记',
      description: '记录导入导出、提醒和离线可用的假设。',
      dueDate: tomorrowKey(),
      priority: 'medium',
      projectId: work?.id,
      tagIds: waiting ? [waiting.id] : [],
      matrixQuadrant: 'schedule',
      kanbanStatus: 'doing',
      sortOrder: 20,
      timestamp,
    }),
    makeTask({
      title: '归档旧参考链接',
      description: '',
      priority: 'low',
      matrixQuadrant: 'eliminate',
      kanbanStatus: 'backlog',
      sortOrder: 30,
      timestamp,
    }),
  ])
}

const repairDuplicateStarterTasks = async () => {
  const translations: Record<
    string,
    Pick<Task, 'title' | 'description' | 'matrixQuadrant' | 'kanbanStatus'>
  > = {
    'Plan the week with a calm backlog review': {
      title: '用 15 分钟梳理本周待办',
      description: '保持轻量：只选三个真正重要的结果。',
      matrixQuadrant: 'do',
      kanbanStatus: 'todo',
    },
    'Draft the product notes for local-first storage': {
      title: '整理本地优先存储的产品笔记',
      description: '记录导入导出、提醒和离线可用的假设。',
      matrixQuadrant: 'schedule',
      kanbanStatus: 'doing',
    },
    'Archive old reference links': {
      title: '归档旧参考链接',
      description: '',
      matrixQuadrant: 'eliminate',
      kanbanStatus: 'backlog',
    },
  }
  const existingTasks = await db.tasks.toArray()
  await Promise.all(
    existingTasks.map((task) => {
      const translation = translations[task.title]
      const statusPatch = getStarterStatusPatch(task)
      if (!translation && !statusPatch) return Promise.resolve()
      return db.tasks.update(task.id, {
        ...(translation ?? {}),
        ...(statusPatch ?? {}),
        updatedAt: now(),
      })
    }),
  )
  const starterTitles = new Set([
    '用 15 分钟梳理本周待办',
    '整理本地优先存储的产品笔记',
    '归档旧参考链接',
  ])
  const tasks = await db.tasks.orderBy('sortOrder').toArray()
  const seen = new Set<string>()
  const duplicateIds: string[] = []
  tasks.forEach((task) => {
    if (!starterTitles.has(task.title)) return
    if (seen.has(task.title)) duplicateIds.push(task.id)
    seen.add(task.title)
  })
  if (duplicateIds.length) await db.tasks.bulkDelete(duplicateIds)
}

function getStarterStatusPatch(task: Task): Partial<Task> | undefined {
  if (task.title === '用 15 分钟梳理本周待办') {
    return { matrixQuadrant: 'do', kanbanStatus: 'todo' }
  }
  if (task.title === '整理本地优先存储的产品笔记') {
    return { matrixQuadrant: 'schedule', kanbanStatus: 'doing' }
  }
  if (task.title === '归档旧参考链接') {
    return { matrixQuadrant: 'eliminate', kanbanStatus: 'backlog' }
  }
  return undefined
}

export const useTasks = () =>
  useLiveQuery(() => db.tasks.orderBy('sortOrder').toArray(), [], [])

export const createTask = async (draft: TaskDraft) => {
  const title = draft.title.trim()
  if (!title) return undefined

  const timestamp = now()
  const last = await db.tasks.orderBy('sortOrder').last()
  const task: Task = makeTask({
    title,
    description: draft.description ?? '',
    dueDate: draft.dueDate,
    priority: draft.priority ?? 'none',
    projectId: draft.projectId,
    tagIds: draft.tagIds ?? [],
    sortOrder: (last?.sortOrder ?? 0) + 10,
    timestamp,
  })
  await db.tasks.add(task)
  return task.id
}

export const updateTask = async (id: string, patch: Partial<Task>) =>
  db.tasks.update(id, { ...patch, updatedAt: now() })

export const toggleTaskComplete = async (task: Task) =>
  updateTask(task.id, {
    completed: !task.completed,
    completedAt: task.completed ? undefined : now(),
    kanbanStatus: task.completed ? 'todo' : 'done',
  })

export const archiveTask = async (id: string) =>
  updateTask(id, { archived: true })

export const addSubtask = async (task: Task, title: string) => {
  const cleanTitle = title.trim()
  if (!cleanTitle) return
  const subtask: Subtask = {
    id: createId(),
    title: cleanTitle,
    completed: false,
    sortOrder: task.subtasks.length + 1,
  }
  await updateTask(task.id, { subtasks: [...task.subtasks, subtask] })
}

export const updateSubtask = async (
  task: Task,
  subtaskId: string,
  patch: Partial<Subtask>,
) => {
  await updateTask(task.id, {
    subtasks: task.subtasks.map((subtask) =>
      subtask.id === subtaskId ? { ...subtask, ...patch } : subtask,
    ),
  })
}

export const deleteSubtask = async (task: Task, subtaskId: string) => {
  await updateTask(task.id, {
    subtasks: task.subtasks.filter((subtask) => subtask.id !== subtaskId),
  })
}

export const reorderTasks = async (orderedIds: string[]) => {
  const timestamp = now()
  await db.transaction('rw', db.tasks, async () => {
    await Promise.all(
      orderedIds.map((id, index) =>
        db.tasks.update(id, { sortOrder: (index + 1) * 10, updatedAt: timestamp }),
      ),
    )
  })
}

function makeTask({
  title,
  description = '',
  dueDate,
  priority = 'none',
  projectId,
  tagIds = [],
  matrixQuadrant,
  kanbanStatus = 'todo',
  sortOrder,
  timestamp,
}: {
  title: string
  description?: string
  dueDate?: string
  priority?: Task['priority']
  projectId?: string
  tagIds?: string[]
  matrixQuadrant?: Task['matrixQuadrant']
  kanbanStatus?: Task['kanbanStatus']
  sortOrder: number
  timestamp: string
}): Task {
  return {
    id: createId(),
    title,
    description,
    completed: false,
    dueDate,
    priority,
    projectId,
    tagIds,
    subtasks: [],
    kanbanStatus,
    habitConfig: { enabled: false },
    pomodoroStats: { estimate: 0, completed: 0, totalFocusMinutes: 0 },
    matrixQuadrant,
    calendarMeta: { allDay: true },
    createdAt: timestamp,
    updatedAt: timestamp,
    sortOrder,
    archived: false,
  }
}
