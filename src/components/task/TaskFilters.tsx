import { Search, SlidersHorizontal } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Project } from '@/types/project'
import type { Tag } from '@/types/tag'
import type { FilterState } from '@/utils/filters'

interface TaskFiltersProps {
  filters: FilterState
  projects: Project[]
  tags: Tag[]
  count: number
  onChange: (patch: Partial<FilterState>) => void
}

export function TaskFilters({
  filters,
  projects,
  tags,
  count,
  onChange,
}: TaskFiltersProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={filters.search}
            onChange={(event) => onChange({ search: event.target.value })}
            placeholder="搜索任务"
            className="h-10 rounded-xl border-0 bg-muted/70 pl-9 shadow-none focus-visible:ring-2"
          />
        </div>
        <Badge variant="secondary" className="h-7 rounded-lg px-2.5">
          {count} 项
        </Badge>
      </div>

      <div className="flex items-center gap-2">
        <SlidersHorizontal className="text-muted-foreground" aria-hidden="true" />
        <FilterSelect
          value={filters.date}
          placeholder="Date"
          onValueChange={(date) => onChange({ date: date as FilterState['date'] })}
          items={[
            ['all', '任意日期'],
            ['today', '今天'],
            ['tomorrow', '明天'],
            ['next7', '未来 7 天'],
            ['none', '无日期'],
          ]}
        />
        <FilterSelect
          value={filters.priority}
          placeholder="优先级"
          onValueChange={(priority) =>
            onChange({ priority: priority as FilterState['priority'] })
          }
          items={[
            ['all', '任意优先级'],
            ['none', '无优先级'],
            ['low', '低'],
            ['medium', '中'],
            ['high', '高'],
          ]}
        />
        <FilterSelect
          value={filters.project}
          placeholder="项目"
          onValueChange={(project) => onChange({ project })}
          items={[['all', '任意项目'], ...projects.map((project) => [project.id, project.name])]}
        />
        <FilterSelect
          value={filters.tag}
          placeholder="标签"
          onValueChange={(tag) => onChange({ tag })}
          items={[['all', '任意标签'], ...tags.map((tag) => [tag.id, tag.name])]}
        />
      </div>
    </div>
  )
}

function FilterSelect({
  value,
  placeholder,
  items,
  onValueChange,
}: {
  value: string
  placeholder: string
  items: string[][]
  onValueChange: (value: string) => void
}) {
  const selectedLabel =
    items.find(([itemValue]) => itemValue === value)?.[1] ?? placeholder

  return (
    <Select
      value={value}
      onValueChange={(nextValue) => {
        if (nextValue) onValueChange(nextValue)
      }}
    >
      <SelectTrigger size="sm" className="bg-card">
        <SelectValue placeholder={placeholder}>
          <span className="truncate">{selectedLabel}</span>
        </SelectValue>
      </SelectTrigger>
      <SelectContent align="start">
        <SelectGroup>
          {items.map(([itemValue, label]) => (
            <SelectItem key={itemValue} value={itemValue}>
              {label}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
