'use client'

import { UniversalEditor } from '@/components/editor/UniversalEditor'

export default function NewsletterUploadPage() {
  return (
    <UniversalEditor
      contentType="NEWSLETTER"
      mode="create"
    />
  )
}