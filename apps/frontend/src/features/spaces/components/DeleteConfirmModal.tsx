'use client'
import { Modal } from '@/components/ui/Modal'
import { Button } from '@/components/ui/Button'
import { Space } from '@metaspace/shared'
import { useDeleteSpace } from '../hooks/useDeleteSpace'

interface Props { open: boolean; onClose: () => void; space: Space }

export function DeleteConfirmModal({ open, onClose, space }: Props) {
  const { mutate: deleteSpace, isPending } = useDeleteSpace()

  return (
    <Modal open={open} onClose={onClose} title="Delete space?">
      <p className="mb-6 text-sm text-gray-600">
        <strong>{space.name}</strong> will be permanently deleted. This cannot be undone.
      </p>
      <div className="flex gap-3 justify-end">
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant="danger" loading={isPending} onClick={() => deleteSpace(space.id, { onSuccess: onClose })}>
          Delete
        </Button>
      </div>
    </Modal>
  )
}
