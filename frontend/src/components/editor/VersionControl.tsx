'use client'

import { useState, useEffect } from 'react'
import { History, RotateCcw, GitBranch, Clock, User } from 'lucide-react'

interface Version {
  id: string
  contentId: string
  version: number
  title: string
  changes: string
  createdBy: string
  createdAt: string
  content: any
}

interface VersionControlProps {
  contentId: string
  onRestore: (version: Version) => void
}

export function VersionControl({ contentId, onRestore }: VersionControlProps) {
  const [versions, setVersions] = useState<Version[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedVersion, setSelectedVersion] = useState<Version | null>(null)

  useEffect(() => {
    loadVersions()
  }, [contentId])

  const loadVersions = async () => {
    try {
      const { apiClient } = await import('@/lib/api')
      const data = await apiClient.get(`/api/content/${contentId}/versions`) as { versions: Version[] }
      setVersions(data.versions || [])
    } catch (error) {
      console.error('Failed to load versions:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleRestore = async (version: Version) => {
    if (confirm(`Restore to version ${version.version}? This will create a new version.`)) {
      onRestore(version)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString()
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
      </div>
    )
  }

  return (
    <div className="bg-card border border-border rounded-lg p-4">
      <div className="flex items-center gap-2 mb-4">
        <History className="h-4 w-4" />
        <h3 className="font-semibold">Version History</h3>
      </div>

      <div className="space-y-2 max-h-96 overflow-y-auto">
        {versions.map((version) => (
          <div
            key={version.id}
            className={`p-3 border rounded cursor-pointer transition-colors ${
              selectedVersion?.id === version.id
                ? 'border-primary bg-primary/5'
                : 'border-border hover:bg-muted/50'
            }`}
            onClick={() => setSelectedVersion(version)}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <GitBranch className="h-3 w-3" />
                <span className="font-medium text-sm">v{version.version}</span>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation()
                  handleRestore(version)
                }}
                className="p-1 hover:bg-muted rounded"
                title="Restore this version"
              >
                <RotateCcw className="h-3 w-3" />
              </button>
            </div>
            
            <div className="text-sm text-muted-foreground mb-1">
              {version.changes || 'No description'}
            </div>
            
            <div className="flex items-center gap-4 text-xs text-muted-foreground">
              <div className="flex items-center gap-1">
                <User className="h-3 w-3" />
                {version.createdBy}
              </div>
              <div className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {formatDate(version.createdAt)}
              </div>
            </div>
          </div>
        ))}
        
        {versions.length === 0 && (
          <div className="text-center text-muted-foreground py-4">
            No version history available
          </div>
        )}
      </div>

      {selectedVersion && (
        <div className="mt-4 pt-4 border-t border-border">
          <h4 className="font-medium mb-2">Version {selectedVersion.version} Preview</h4>
          <div className="bg-muted/50 p-3 rounded text-sm max-h-32 overflow-y-auto">
            <div className="font-medium mb-1">{selectedVersion.title}</div>
            <div className="text-muted-foreground">
              {selectedVersion.content?.description || 'No description'}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}