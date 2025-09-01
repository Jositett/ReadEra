'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'

interface ModalPortalProps {
  children: React.ReactNode
  isOpen: boolean
  onClose: () => void
  wrapperClassName?: string
}

export function ModalPortal({ children, isOpen, onClose, wrapperClassName }: ModalPortalProps) {
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    return () => setMounted(false)
  }, [])

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = 'unset'
    }

    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [isOpen])

  if (!mounted || !isOpen) return null

  return createPortal(
    <div className={`fixed inset-0 z-50 flex items-center justify-center p-4 ${wrapperClassName ?? ''}`}>
      <div 
        className="fixed inset-0 bg-black/10 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-md">
        {children}
      </div>
    </div>,
    document.body
  )
}