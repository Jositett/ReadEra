'use client'

import { useState } from 'react'
import { Send, Clock, Eye, CheckCircle, AlertCircle, Calendar } from 'lucide-react'

interface PublishingWorkflowProps {
  contentId?: string
  currentStatus: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
  onStatusChange: (status: string, options?: any) => Promise<void>
}

export function PublishingWorkflow({ contentId, currentStatus, onStatusChange }: PublishingWorkflowProps) {
  const [isPublishing, setIsPublishing] = useState(false)
  const [scheduleDate, setScheduleDate] = useState('')
  const [showScheduler, setShowScheduler] = useState(false)

  const handlePublish = async () => {
    setIsPublishing(true)
    try {
      await onStatusChange('PUBLISHED')
    } catch (error) {
      console.error('Failed to publish:', error)
    } finally {
      setIsPublishing(false)
    }
  }

  const handleSchedule = async () => {
    if (!scheduleDate) return
    
    setIsPublishing(true)
    try {
      await onStatusChange('SCHEDULED', { publishAt: scheduleDate })
      setShowScheduler(false)
    } catch (error) {
      console.error('Failed to schedule:', error)
    } finally {
      setIsPublishing(false)
    }
  }

  const handleUnpublish = async () => {
    if (confirm('Are you sure you want to unpublish this content?')) {
      await onStatusChange('DRAFT')
    }
  }

  const handleArchive = async () => {
    if (confirm('Are you sure you want to archive this content?')) {
      await onStatusChange('ARCHIVED')
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'PUBLISHED':
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'DRAFT':
        return <AlertCircle className="h-4 w-4 text-yellow-600" />
      case 'ARCHIVED':
        return <Eye className="h-4 w-4 text-gray-600" />
      default:
        return <Clock className="h-4 w-4 text-blue-600" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'PUBLISHED':
        return 'text-green-600 bg-green-100'
      case 'DRAFT':
        return 'text-yellow-600 bg-yellow-100'
      case 'ARCHIVED':
        return 'text-gray-600 bg-gray-100'
      default:
        return 'text-blue-600 bg-blue-100'
    }
  }

  return (
    <div className="bg-card border border-border rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold">Publishing</h3>
        <div className={`flex items-center gap-2 px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(currentStatus)}`}>
          {getStatusIcon(currentStatus)}
          {currentStatus}
        </div>
      </div>

      <div className="space-y-3">
        {currentStatus === 'DRAFT' && (
          <>
            <button
              onClick={handlePublish}
              disabled={isPublishing}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              {isPublishing ? 'Publishing...' : 'Publish Now'}
            </button>

            <button
              onClick={() => setShowScheduler(!showScheduler)}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-border rounded hover:bg-muted"
            >
              <Calendar className="h-4 w-4" />
              Schedule Publication
            </button>

            {showScheduler && (
              <div className="space-y-2 p-3 bg-muted/50 rounded">
                <label className="block text-sm font-medium">
                  Publish Date & Time
                </label>
                <input
                  type="datetime-local"
                  value={scheduleDate}
                  onChange={(e) => setScheduleDate(e.target.value)}
                  className="w-full px-3 py-2 border border-border rounded bg-background"
                  min={new Date().toISOString().slice(0, 16)}
                />
                <div className="flex gap-2">
                  <button
                    onClick={handleSchedule}
                    disabled={!scheduleDate || isPublishing}
                    className="flex-1 px-3 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50 text-sm"
                  >
                    Schedule
                  </button>
                  <button
                    onClick={() => setShowScheduler(false)}
                    className="flex-1 px-3 py-1 border border-border rounded hover:bg-muted text-sm"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {currentStatus === 'PUBLISHED' && (
          <>
            <button
              onClick={handleUnpublish}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-yellow-600 text-yellow-600 rounded hover:bg-yellow-50"
            >
              <AlertCircle className="h-4 w-4" />
              Unpublish
            </button>

            <button
              onClick={handleArchive}
              className="w-full flex items-center justify-center gap-2 px-4 py-2 border border-gray-600 text-gray-600 rounded hover:bg-gray-50"
            >
              <Eye className="h-4 w-4" />
              Archive
            </button>
          </>
        )}

        {currentStatus === 'ARCHIVED' && (
          <button
            onClick={() => onStatusChange('DRAFT')}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            <AlertCircle className="h-4 w-4" />
            Restore to Draft
          </button>
        )}

        <div className="pt-3 border-t border-border">
          <div className="text-xs text-muted-foreground space-y-1">
            <div>• Draft: Content is being edited</div>
            <div>• Published: Content is live and visible</div>
            <div>• Archived: Content is hidden but preserved</div>
          </div>
        </div>
      </div>
    </div>
  )
}