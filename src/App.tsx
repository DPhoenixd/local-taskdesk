import { useEffect, useMemo, useState } from 'react'
import { MainLayout } from '@/components/layout/MainLayout'
import { TaskDetailPanel } from '@/components/layout/TaskDetailPanel'
import { KanbanView } from '@/components/task/KanbanView'
import { QuadrantView } from '@/components/task/QuadrantView'
import { TaskList } from '@/components/task/TaskList'
import {
  archiveProject,
  createProject,
  renameProject,
  seedProjects,
  useProjects,
} from '@/store/projectStore'
import {
  archiveKanbanColumn,
  createKanbanColumn,
  renameKanbanColumn,
  seedKanbanColumns,
  useKanbanColumns,
} from '@/store/kanbanStore'
import { createTag, deleteTag, renameTag, seedTags, useTags } from '@/store/tagStore'
import {
  addSubtask,
  archiveTask,
  createTask,
  deleteSubtask,
  reorderTasks,
  seedTasks,
  toggleTaskComplete,
  updateSubtask,
  updateTask,
  useTasks,
} from '@/store/taskStore'
import { applyTaskFilters, initialFilters, type FilterState } from '@/utils/filters'

function App() {
  const tasks = useTasks()
  const projects = useProjects()
  const tags = useTags()
  const kanbanColumns = useKanbanColumns()
  const [filters, setFilters] = useState<FilterState>(initialFilters)
  const [selectedTaskId, setSelectedTaskId] = useState<string>()
  const [theme, setTheme] = useState<'light' | 'dark'>(() =>
    localStorage.getItem('taskdesk-theme') === 'dark' ? 'dark' : 'light',
  )

  useEffect(() => {
    void seedProjects().then(seedTags).then(seedKanbanColumns).then(seedTasks)
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    localStorage.setItem('taskdesk-theme', theme)
  }, [theme])

  const visibleTasks = useMemo(
    () => applyTaskFilters(tasks ?? [], filters),
    [filters, tasks],
  )

  const selectedTask = useMemo(() => {
    const next = (tasks ?? []).find((task) => task.id === selectedTaskId && !task.archived)
    return next
  }, [selectedTaskId, tasks])

  useEffect(() => {
    if (!selectedTaskId && visibleTasks[0]) setSelectedTaskId(visibleTasks[0].id)
    if (selectedTaskId && !selectedTask && visibleTasks[0]) {
      setSelectedTaskId(visibleTasks[0].id)
    }
  }, [selectedTask, selectedTaskId, visibleTasks])

  const updateFilters = (patch: Partial<FilterState>) => {
    setFilters((current) => ({ ...current, ...patch }))
  }

  return (
    <MainLayout
      filters={filters}
      projects={projects ?? []}
      tags={tags ?? []}
      theme={theme}
      onThemeToggle={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}
      onNavigate={updateFilters}
      onCreateProject={createProject}
      onRenameProject={renameProject}
      onArchiveProject={archiveProject}
      onCreateTag={createTag}
      onRenameTag={renameTag}
      onDeleteTag={deleteTag}
      list={
        filters.nav === 'kanban' ? (
          <KanbanView
            filters={filters}
            tasks={visibleTasks}
            columns={kanbanColumns ?? []}
            projects={projects ?? []}
            tags={tags ?? []}
            selectedTaskId={selectedTaskId}
            onFiltersChange={updateFilters}
            onCreate={async (title) => {
              const id = await createTask({ title })
              if (id) setSelectedTaskId(id)
            }}
            onSelect={setSelectedTaskId}
            onToggle={(task) => void toggleTaskComplete(task)}
            onRenameTask={(taskId, title) => void updateTask(taskId, { title })}
            onMove={(taskId, kanbanStatus) =>
              void updateTask(taskId, {
                kanbanStatus,
                completed: kanbanStatus === 'done',
                completedAt: kanbanStatus === 'done' ? new Date().toISOString() : undefined,
              })
            }
            onCreateColumn={createKanbanColumn}
            onRenameColumn={renameKanbanColumn}
            onArchiveColumn={archiveKanbanColumn}
          />
        ) : filters.nav === 'matrix' ? (
          <QuadrantView
            filters={filters}
            tasks={visibleTasks}
            projects={projects ?? []}
            tags={tags ?? []}
            selectedTaskId={selectedTaskId}
            onFiltersChange={updateFilters}
            onCreate={async (title) => {
              const id = await createTask({ title })
              if (id) setSelectedTaskId(id)
            }}
            onSelect={setSelectedTaskId}
            onToggle={(task) => void toggleTaskComplete(task)}
            onMove={(taskId, matrixQuadrant) => void updateTask(taskId, { matrixQuadrant })}
          />
        ) : (
          <TaskList
            filters={filters}
            tasks={visibleTasks}
            projects={projects ?? []}
            tags={tags ?? []}
            selectedTaskId={selectedTaskId}
            onFiltersChange={updateFilters}
            onCreate={async (title) => {
              const id = await createTask({ title })
              if (id) setSelectedTaskId(id)
            }}
            onSelect={setSelectedTaskId}
            onToggle={(task) => void toggleTaskComplete(task)}
            onDelete={(taskId) => void archiveTask(taskId)}
            onRename={(taskId, title) => void updateTask(taskId, { title })}
            onReorder={(orderedIds) => void reorderTasks(orderedIds)}
          />
        )
      }
      detail={
        <TaskDetailPanel
          task={selectedTask}
          projects={projects ?? []}
          tags={tags ?? []}
          kanbanColumns={kanbanColumns ?? []}
          onUpdate={(taskId, patch) => void updateTask(taskId, patch)}
          onDelete={(taskId) => void archiveTask(taskId)}
          onAddSubtask={addSubtask}
          onUpdateSubtask={updateSubtask}
          onDeleteSubtask={deleteSubtask}
        />
      }
    />
  )
}

export default App
