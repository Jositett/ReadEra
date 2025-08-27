'use client'

import { useState, useCallback } from 'react'
import { useDropzone } from 'react-dropzone'
import { Upload, X, Image as ImageIcon, File, Trash2 } from 'lucide-react'

interface MediaFile {
  id: string
  name: string
  url: string
  type: string
  size: number
  uploadedAt: string
}

interface MediaManagerProps {
  onSelect?: (file: MediaFile) => void
  onClose?: () => void
  allowedTypes?: string[]
}

export function MediaManager({ onSelect, onClose, allowedTypes = ['image/*'] }: MediaManagerProps) {
  const [files, setFiles] = useState<MediaFile[]>([])
  const [uploading, setUploading] = useState(false)
  const [selectedFile, setSelectedFile] = useState<MediaFile | null>(null)

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    setUploading(true)
    try {
      for (const file of acceptedFiles) {
        // Simulate upload - replace with actual API call
        const newFile: MediaFile = {
          id: `file-${Date.now()}-${Math.random()}`,
          name: file.name,
          url: URL.createObjectURL(file),
          type: file.type,
          size: file.size,
          uploadedAt: new Date().toISOString()
        }
        setFiles(prev => [...prev, newFile])
      }
    } catch (error) {
      console.error('Upload failed:', error)
    } finally {
      setUploading(false)
    }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: allowedTypes.reduce((acc, type) => ({ ...acc, [type]: [] }), {}),
    maxSize: 10 * 1024 * 1024, // 10MB
  })

  const handleSelect = (file: MediaFile) => {
    setSelectedFile(file)
    onSelect?.(file)
  }

  const handleDelete = (fileId: string) => {
    setFiles(prev => prev.filter(f => f.id !== fileId))
    if (selectedFile?.id === fileId) {
      setSelectedFile(null)
    }
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-background border border-border rounded-lg w-full max-w-4xl h-[80vh] flex flex-col">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <h2 className="text-lg font-semibold">Media Manager</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-muted rounded"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 flex">
          <div className="flex-1 p-4">
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-lg p-8 text-center mb-4 cursor-pointer transition-colors ${
                isDragActive
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:border-primary/50'
              }`}
            >
              <input {...getInputProps()} />
              <Upload className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
              <p className="text-sm text-muted-foreground">
                {isDragActive
                  ? 'Drop files here...'
                  : 'Drag & drop files here, or click to select'}
              </p>
              <p className="text-xs text-muted-foreground mt-1">
                Max file size: 10MB
              </p>
            </div>

            <div className="grid grid-cols-4 gap-4 max-h-96 overflow-y-auto">
              {files.map((file) => (
                <div
                  key={file.id}
                  className={`border rounded-lg p-2 cursor-pointer transition-colors ${
                    selectedFile?.id === file.id
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/50'
                  }`}
                  onClick={() => handleSelect(file)}
                >
                  <div className="aspect-square bg-muted rounded mb-2 flex items-center justify-center overflow-hidden">
                    {file.type.startsWith('image/') ? (
                      <img
                        src={file.url}
                        alt={file.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <File className="h-8 w-8 text-muted-foreground" />
                    )}
                  </div>
                  <div className="text-xs">
                    <p className="font-medium truncate" title={file.name}>
                      {file.name}
                    </p>
                    <p className="text-muted-foreground">
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                  <button
                    onClick={(e) => {
                      e.stopPropagation()
                      handleDelete(file.id)
                    }}
                    className="absolute top-1 right-1 p-1 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>

            {uploading && (
              <div className="text-center py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto"></div>
                <p className="text-sm text-muted-foreground mt-2">Uploading...</p>
              </div>
            )}
          </div>

          {selectedFile && (
            <div className="w-80 border-l border-border p-4">
              <h3 className="font-semibold mb-4">File Details</h3>
              <div className="space-y-4">
                <div className="aspect-square bg-muted rounded flex items-center justify-center overflow-hidden">
                  {selectedFile.type.startsWith('image/') ? (
                    <img
                      src={selectedFile.url}
                      alt={selectedFile.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <File className="h-16 w-16 text-muted-foreground" />
                  )}
                </div>
                <div className="space-y-2 text-sm">
                  <div>
                    <span className="font-medium">Name:</span>
                    <p className="text-muted-foreground break-all">{selectedFile.name}</p>
                  </div>
                  <div>
                    <span className="font-medium">Size:</span>
                    <p className="text-muted-foreground">{formatFileSize(selectedFile.size)}</p>
                  </div>
                  <div>
                    <span className="font-medium">Type:</span>
                    <p className="text-muted-foreground">{selectedFile.type}</p>
                  </div>
                  <div>
                    <span className="font-medium">URL:</span>
                    <p className="text-muted-foreground break-all text-xs">{selectedFile.url}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleSelect(selectedFile)}
                  className="w-full px-4 py-2 bg-primary text-primary-foreground rounded hover:bg-primary/90"
                >
                  Insert File
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}