import type { Task } from '@/types/task'
import { isWithinNextSevenDays, todayKey, tomorrowKey } from '@/utils/date'

export type NavView =
  | 'inbox'
  | 'today'
  | 'tomorrow'
  | 'next7'
  | 'completed'
  | 'matrix'
  | 'kanban'
  | 'project'
  | 'tag'
  | 'settings'

export interface FilterState {
  nav: NavView
  projectId?: string
  tagId?: string
  search: string
  date: 'all' | 'today' | 'tomorrow' | 'next7' | 'none'
  priority: 'all' | Task['priority']
  project: 'all' | string
  tag: 'all' | string
}

export const initialFilters: FilterState = {
  nav: 'inbox',
  search: '',
  date: 'all',
  priority: 'all',
  project: 'all',
  tag: 'all',
}

export const getViewTitle = (filters: FilterState) => {
  if (filters.nav === 'today') return '今天'
  if (filters.nav === 'tomorrow') return '明天'
  if (filters.nav === 'next7') return '未来 7 天'
  if (filters.nav === 'completed') return '已完成'
  if (filters.nav === 'matrix') return '四象限'
  if (filters.nav === 'kanban') return '订单看板'
  if (filters.nav === 'project') return '项目'
  if (filters.nav === 'tag') return '标签'
  if (filters.nav === 'settings') return '设置'
  return '收件箱'
}

export const applyTaskFilters = (tasks: Task[], filters: FilterState) => {
  const query = filters.search.trim().toLowerCase()

  return tasks
    .filter((task) => !task.archived)
    .filter((task) => {
      if (filters.nav === 'completed') return task.completed
      if (filters.nav === 'today') return !task.completed && task.dueDate === todayKey()
      if (filters.nav === 'tomorrow') {
        return !task.completed && task.dueDate === tomorrowKey()
      }
      if (filters.nav === 'next7') {
        return !task.completed && isWithinNextSevenDays(task.dueDate)
      }
      if (filters.nav === 'matrix') return !task.completed
      if (filters.nav === 'kanban') return !task.archived
      if (filters.nav === 'project') return task.projectId === filters.projectId
      if (filters.nav === 'tag') return task.tagIds.includes(filters.tagId ?? '')
      return !task.completed
    })
    .filter((task) => {
      if (!query) return true
      return `${task.title} ${task.description}`.toLowerCase().includes(query)
    })
    .filter((task) => {
      if (filters.date === 'today') return task.dueDate === todayKey()
      if (filters.date === 'tomorrow') return task.dueDate === tomorrowKey()
      if (filters.date === 'next7') return isWithinNextSevenDays(task.dueDate)
      if (filters.date === 'none') return !task.dueDate
      return true
    })
    .filter((task) => filters.priority === 'all' || task.priority === filters.priority)
    .filter((task) => filters.project === 'all' || task.projectId === filters.project)
    .filter((task) => filters.tag === 'all' || task.tagIds.includes(filters.tag))
    .sort((a, b) => Number(a.completed) - Number(b.completed) || a.sortOrder - b.sortOrder)
}
