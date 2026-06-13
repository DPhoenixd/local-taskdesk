import type { KanbanColumn } from '@/types/kanban'

export const fallbackKanbanLabel = (status: string, columns: KanbanColumn[]) =>
  columns.find((column) => column.id === status)?.name ?? status
