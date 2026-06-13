import { useLiveQuery } from 'dexie-react-hooks'
import { createId, db } from '@/db/dexie'
import type { Tag } from '@/types/tag'

const now = () => new Date().toISOString()

const tagColors = ['#2563eb', '#f97316', '#64748b', '#14b8a6', '#a855f7', '#ef4444']

const starterTags: Array<Pick<Tag, 'name' | 'color'>> = [
  { name: '深度工作', color: '#2563eb' },
  { name: '跑腿', color: '#f97316' },
  { name: '等待中', color: '#64748b' },
]

let seedPromise: Promise<void> | undefined

export const seedTags = async () => {
  if (seedPromise) return seedPromise
  seedPromise = seedTagsOnce()
  return seedPromise
}

const seedTagsOnce = async () => {
  await repairDuplicateTags()
  if ((await db.tags.count()) > 0) return
  const timestamp = now()
  await db.tags.bulkAdd(
    starterTags.map((tag) => ({
      id: createId(),
      ...tag,
      createdAt: timestamp,
      updatedAt: timestamp,
    })),
  )
}

const repairDuplicateTags = async () => {
  await Promise.all(
    [
      ['Deep Work', '深度工作'],
      ['Errand', '跑腿'],
      ['Waiting', '等待中'],
    ].map(([from, to]) => db.tags.where('name').equals(from).modify({ name: to })),
  )
  const tags = await db.tags.orderBy('name').toArray()
  const seen = new Set<string>()
  const duplicateIds: string[] = []
  tags.forEach((tag) => {
    const key = tag.name.toLowerCase()
    if (seen.has(key)) duplicateIds.push(tag.id)
    seen.add(key)
  })
  if (duplicateIds.length) await db.tags.bulkDelete(duplicateIds)
}

export const useTags = () =>
  useLiveQuery(() => db.tags.orderBy('name').toArray(), [], [])

export const createTag = async (name: string) => {
  const cleanName = name.trim()
  if (!cleanName) return undefined

  const timestamp = now()
  const count = await db.tags.count()
  const tag: Tag = {
    id: createId(),
    name: cleanName,
    color: tagColors[count % tagColors.length],
    createdAt: timestamp,
    updatedAt: timestamp,
  }

  await db.tags.add(tag)
  return tag.id
}

export const renameTag = async (id: string, name: string) => {
  const cleanName = name.trim()
  if (!cleanName) return
  await db.tags.update(id, { name: cleanName, updatedAt: now() })
}

export const deleteTag = async (id: string) => {
  await db.transaction('rw', db.tags, db.tasks, async () => {
    await db.tags.delete(id)
    const tasks = await db.tasks.where('tagIds').equals(id).toArray()
    await Promise.all(
      tasks.map((task) =>
        db.tasks.update(task.id, {
          tagIds: task.tagIds.filter((tagId) => tagId !== id),
          updatedAt: now(),
        }),
      ),
    )
  })
}
