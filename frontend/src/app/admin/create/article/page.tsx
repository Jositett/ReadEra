'use client'

import { UniversalEditor } from '@/components/editor/UniversalEditor'

export default function CreateArticlePage() {
  return (
    <UniversalEditor
      contentType="ARTICLE"
      mode="create"
    />
  )
}