'use client'

import { BookOpen, FileText, Mail } from 'lucide-react'

interface GenericCoverProps {
  type: 'BOOK' | 'ARTICLE' | 'NEWSLETTER'
  title: string
  className?: string
}

export function GenericCover({ type, title, className = '' }: GenericCoverProps) {
  const getTypeConfig = () => {
    switch (type) {
      case 'BOOK':
        return {
          icon: BookOpen,
          gradient: 'from-blue-500 to-purple-600',
          bgPattern: 'bg-gradient-to-br',
          iconColor: 'text-white/80'
        }
      case 'ARTICLE':
        return {
          icon: FileText,
          gradient: 'from-green-500 to-teal-600',
          bgPattern: 'bg-gradient-to-br',
          iconColor: 'text-white/80'
        }
      case 'NEWSLETTER':
        return {
          icon: Mail,
          gradient: 'from-orange-500 to-red-600',
          bgPattern: 'bg-gradient-to-br',
          iconColor: 'text-white/80'
        }
      default:
        return {
          icon: BookOpen,
          gradient: 'from-gray-500 to-gray-600',
          bgPattern: 'bg-gradient-to-br',
          iconColor: 'text-white/80'
        }
    }
  }

  const config = getTypeConfig()
  const Icon = config.icon

  return (
    <div className={`${config.bgPattern} ${config.gradient} relative overflow-hidden ${className}`}>
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute top-4 left-4 w-8 h-8 border border-white/20 rounded"></div>
        <div className="absolute top-8 right-6 w-6 h-6 border border-white/20 rounded-full"></div>
        <div className="absolute bottom-6 left-6 w-4 h-4 border border-white/20 rounded"></div>
        <div className="absolute bottom-4 right-4 w-10 h-10 border border-white/20 rounded"></div>
      </div>
      
      {/* Main content */}
      <div className="relative h-full flex flex-col items-center justify-center p-4 text-center">
        <Icon className={`w-12 h-12 ${config.iconColor} mb-3`} />
        <div className="text-white/90 font-semibold text-sm leading-tight line-clamp-3">
          {title}
        </div>
        <div className="text-white/60 text-xs mt-2 uppercase tracking-wide">
          {type.toLowerCase()}
        </div>
      </div>
      
      {/* Subtle overlay */}
      <div className="absolute inset-0 bg-black/10"></div>
    </div>
  )
}