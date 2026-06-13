import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

interface NewTaskInputProps {
  onCreate: (title: string) => Promise<void>
}

export function NewTaskInput({ onCreate }: NewTaskInputProps) {
  const [title, setTitle] = useState('')

  const submit = async () => {
    const cleanTitle = title.trim()
    if (!cleanTitle) return
    await onCreate(cleanTitle)
    setTitle('')
  }

  return (
    <div className="flex h-12 items-center gap-2 rounded-xl border bg-card px-2 shadow-[0_1px_2px_rgba(15,23,42,0.04)]">
      <Button type="button" size="icon-sm" variant="ghost" onClick={submit}>
        <Plus aria-hidden="true" />
      </Button>
      <Input
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter') void submit()
          if (event.key === 'Escape') setTitle('')
        }}
        placeholder="新建任务"
        className="h-10 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
      />
    </div>
  )
}
