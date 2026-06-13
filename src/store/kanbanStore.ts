import { useLiveQuery } from 'dexie-react-hooks'
import { createId, db } from '@/db/dexie'
import type { KanbanColumn } from '@/types/kanban'

const now = () => new Date().toISOString()

const starterColumns: Array<
  Pick<KanbanColumn, 'id' | 'name' | 'description' | 'color'>
> = [
  { id: 'backlog', name: '线索', description: '刚收集，还未确认', color: '#71717a' },
  { id: 'todo', name: '待处理', description: '已确认，准备开始', color: '#2563eb' },
  { id: 'doing', name: '生产中', description: '正在推进的订单', color: '#7c3aed' },
  { id: 'waiting', name: '待确认', description: '等待客户、供应商或内部确认', color: '#f59e0b' },
  { id: 'done', name: '已完成', description: '交付完成，可复盘', color: '#10b981' },
]

const columnColors = ['#2563eb', '#14b8a6', '#a855f7', '#f97316', '#ef4444', '#64748b']

let seedPromise: Promise<void> | undefined

export const seedKanbanColumns = async () => {
  if (seedPromise) return seedPromise
  seedPromise = seedKanbanColumnsOnce()
  return seedPromise
}

const seedKanbanColumnsOnce = async () => {
  await repairKanbanColumns()
  if ((await db.kanbanColumns.count()) > 0) return
  const timestamp = now()
  await db.kanbanColumns.bulkAdd(
    starterColumns.map((column, index) => ({
      ...column,
      sortOrder: index * 10,
      archived: false,
      createdAt: timestamp,
      updatedAt: timestamp,
    })),
  )
}

const repairKanbanColumns = async () => {
  const timestamp = now()
  await Promise.all(
    starterColumns.map(async (column, index) => {
      const existing = await db.kanbanColumns.get(column.id)
      if (existing) return
      await db.kanbanColumns.add({
        ...column,
        sortOrder: index * 10,
        archived: false,
        createdAt: timestamp,
        updatedAt: timestamp,
      })
    }),
  )
}

export const useKanbanColumns = () =>
  useLiveQuery(
    async () =>
      (await db.kanbanColumns.orderBy('sortOrder').toArray()).filter(
        (column) => !column.archived,
      ),
    [],
    [],
  )

export const createKanbanColumn = async (name: string) => {
  const cleanName = name.trim()
  if (!cleanName) return undefined

  const timestamp = now()
  const last = await db.kanbanColumns.orderBy('sortOrder').last()
  const count = await db.kanbanColumns.count()
  const column: KanbanColumn = {
    id: createId(),
    name: cleanName,
    description: '自定义订单状态',
    color: columnColors[count % columnColors.length],
    sortOrder: (last?.sortOrder ?? 0) + 10,
    archived: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  }

  await db.kanbanColumns.add(column)
  return column.id
}

export const renameKanbanColumn = async (id: string, name: string) => {
  const cleanName = name.trim()
  if (!cleanName) return
  await db.kanbanColumns.update(id, { name: cleanName, updatedAt: now() })
}

export const archiveKanbanColumn = async (id: string) => {
  if (id === 'todo') return
  const timestamp = now()
  await db.transaction('rw', db.kanbanColumns, db.tasks, async () => {
    await db.kanbanColumns.update(id, { archived: true, updatedAt: timestamp })
    const tasks = await db.tasks.where('kanbanStatus').equals(id).toArray()
    await Promise.all(
      tasks.map((task) =>
        db.tasks.update(task.id, {
          kanbanStatus: 'todo',
          completed: false,
          completedAt: undefined,
          updatedAt: timestamp,
        }),
      ),
    )
  })
}
