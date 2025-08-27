'use client'

import { UniversalEditor } from '@/components/editor/UniversalEditor'

export default function CreateBookPage() {
  return (
    <UniversalEditor
      contentType="BOOK"
      mode="create"
    />
  )
}