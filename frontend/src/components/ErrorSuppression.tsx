'use client'

import { useEffect } from 'react'
import { suppressConsoleErrors } from '@/lib/errorSuppression'

export function ErrorSuppression() {
  useEffect(() => {
    suppressConsoleErrors()
  }, [])

  return null
}