'use client'

interface ProgressBarProps {
  progress: number
  chapterProgress?: number
  showChapterProgress?: boolean
}

export function ProgressBar({ progress, chapterProgress, showChapterProgress }: ProgressBarProps) {
  return (
    <div className="fixed top-0 left-0 right-0 z-50">
      <div className="h-2 bg-gray-200/30 dark:bg-gray-700/30">
        {/* Book Progress (background) */}
        <div
          className="h-full bg-blue-600/50 transition-all duration-300 ease-out"
          style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
        />
        {/* Chapter Progress (foreground) */}
        {showChapterProgress && chapterProgress !== undefined && (
          <div
            className="absolute top-0 h-full bg-green-500 transition-all duration-300 ease-out"
            style={{ width: `${Math.max(0, Math.min(100, chapterProgress))}%` }}
          />
        )}
      </div>
    </div>
  )
}