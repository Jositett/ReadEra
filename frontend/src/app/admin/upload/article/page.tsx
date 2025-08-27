'use client'

import { UniversalEditor } from '@/components/editor/UniversalEditor'

export default function ArticleUploadPage() {
  return (
    <UniversalEditor
      contentType="ARTICLE"
      mode="create"
    />
  )
}