'use client'
import { useState } from 'react'
import { Modal } from '@/components/ui/Modal'
import { Input } from '@/components/ui/Input'
import { Button } from '@/components/ui/Button'
import { useCreateSpace } from '../hooks/useCreateSpace'

interface Props { open: boolean; onClose: () => void }

export function CreateSpaceModal({ open, onClose }: Props) {
  const [name, setName] = useState('')
  const { mutate: createSpace, isPending } = useCreateSpace()

  return (
    <Modal open={open} onClose={onClose} title="Create a new space">
      <form onSubmit={e => { e.preventDefault(); createSpace({ name, width: 40, height: 30 }, { onSuccess: () => { setName(''); onClose() } }) }} className="space-y-4">
        <Input label="Space name" value={name} onChange={e => setName(e.target.value)} placeholder="Team Office" required autoFocus />
        <div className="flex gap-3 justify-end">
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" loading={isPending}>Create</Button>
        </div>
      </form>
    </Modal>
  )
}
