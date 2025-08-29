'use client'

interface LoadingSpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
  theme?: 'light' | 'dark' | 'sepia'
}

export function LoadingSpinner({ size = 'md', className = '', theme = 'light' }: LoadingSpinnerProps) {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8'
  }

  const getSpinnerColor = () => {
    switch (theme) {
      case 'dark':
        return 'text-gray-300'
      case 'sepia':
        return 'text-amber-700'
      default:
        return 'text-slate-600'
    }
  }

  return (
    <div className={`inline-flex items-center justify-center ${className}`}>
      <div className={`animate-spin rounded-full border-2 border-current border-t-transparent ${sizeClasses[size]} ${getSpinnerColor()}`}>
        <span className="sr-only">Loading...</span>
      </div>
    </div>
  )
}