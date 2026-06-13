import { useLiveQuery } from 'dexie-react-hooks'
import { createId, db } from '@/db/dexie'
import type { Project } from '@/types/project'

const now = () => new Date().toISOString()

const projectColors = ['#4f7cff', '#14b8a6', '#a855f7', '#f97316', '#ef4444', '#64748b']

const starterProjects: Array<Pick<Project, 'name' | 'color' | 'icon'>> = [
  { name: '个人', color: '#4f7cff', icon: 'Home' },
  { name: '工作', color: '#14b8a6', icon: 'Briefcase' },
  { name: '想法', color: '#a855f7', icon: 'Sparkles' },
]

let seedPromise: Promise<void> | undefined

export const seedProjects = async () => {
  if (seedPromise) return seedPromise
  seedPromise = seedProjectsOnce()
  return seedPromise
}

const seedProjectsOnce = async () => {
  await repairDuplicateProjects()
  if ((await db.projects.count()) > 0) return
  const timestamp = now()
  await db.projects.bulkAdd(
    starterProjects.map((project, index) => ({
      id: createId(),
      ...project,
      sortOrder: index,
      archived: false,
      createdAt: timestamp,
      updatedAt: timestamp,
    })),
  )
}

const repairDuplicateProjects = async () => {
  await Promise.all(
    [
      ['Personal', '个人'],
      ['Work', '工作'],
      ['Ideas', '想法'],
    ].map(([from, to]) => db.projects.where('name').equals(from).modify({ name: to })),
  )
  const projects = await db.projects.orderBy('sortOrder').toArray()
  const seen = new Set<string>()
  const duplicateIds: string[] = []
  projects.forEach((project) => {
    const key = project.name.toLowerCase()
    if (seen.has(key)) duplicateIds.push(project.id)
    seen.add(key)
  })
  if (duplicateIds.length) await db.projects.bulkDelete(duplicateIds)
}

export const useProjects = () =>
  useLiveQuery(
    async () =>
      (await db.projects.orderBy('sortOrder').toArray()).filter(
        (project) => !project.archived,
      ),
    [],
    [],
  )

export const createProject = async (name: string) => {
  const cleanName = name.trim()
  if (!cleanName) return undefined

  const timestamp = now()
  const last = await db.projects.orderBy('sortOrder').last()
  const count = await db.projects.count()
  const project: Project = {
    id: createId(),
    name: cleanName,
    color: projectColors[count % projectColors.length],
    icon: 'Folder',
    sortOrder: (last?.sortOrder ?? 0) + 10,
    archived: false,
    createdAt: timestamp,
    updatedAt: timestamp,
  }

  await db.projects.add(project)
  return project.id
}

export const renameProject = async (id: string, name: string) => {
  const cleanName = name.trim()
  if (!cleanName) return
  await db.projects.update(id, { name: cleanName, updatedAt: now() })
}

export const archiveProject = async (id: string) => {
  await db.projects.update(id, { archived: true, updatedAt: now() })
}
