'use client'

import { UniversalEditor } from '@/components/editor/UniversalEditor'

export default function CreateNewsletterPage() {
  return (
    <UniversalEditor
      contentType="NEWSLETTER"
      mode="create"
    />
  )
}