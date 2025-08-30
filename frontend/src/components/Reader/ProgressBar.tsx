'use client'

interface ProgressBarProps {
  progress: number
  chapterProgress?: number
  showChapterProgress?: boolean
}

export function ProgressBar({ progress, chapterProgress, showChapterProgress }: ProgressBarProps) {
  return (
    <div className="fixed top-0 left-0 right-0 z-50 h-1">
      <div className="relative w-full h-full reader-progress-bg">
        {/* Book Progress (blue bar) */}
        <div
          className="absolute top-0 left-0 h-full reader-progress-book transition-all duration-300 ease-out"
          style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
        />
        {/* Chapter Progress (green bar overlay) */}
        {showChapterProgress && chapterProgress !== undefined && (
          <div
            className="absolute top-0 left-0 h-full reader-progress-chapter transition-all duration-300 ease-out z-10"
            style={{ width: `${Math.max(0, Math.min(100, chapterProgress))}%` }}
          />
        )}
      </div>
    </div>
  )
}