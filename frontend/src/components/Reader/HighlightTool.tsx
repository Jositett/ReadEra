'use client'

import React, { useState, useCallback, memo } from 'react'
import { useTheme } from '@/components/ThemeProvider'
import { apiClient } from '@/lib/api'

interface HighlightToolProps {
  text: string
  contentId: string
  position: { x: number; y: number }
  onHighlight: () => void
  onBroadcastHighlight?: (payload: { contentId: string; text: string; color: string; position: { x: number; y: number }; note?: string; highlightId?: string }) => void
}

const HIGHLIGHT_COLORS = [
  { name: 'Yellow', value: 'yellow', class: 'bg-yellow-200' },
  { name: 'Green', value: 'green', class: 'bg-green-200' },
  { name: 'Blue', value: 'blue', class: 'bg-blue-200' },
  { name: 'Pink', value: 'pink', class: 'bg-pink-200' },
  { name: 'Purple', value: 'purple', class: 'bg-purple-200' }
]

// Memoized color button component for better performance
const ColorButton = memo<{color: typeof HIGHLIGHT_COLORS[0], selectedColor: string, onSelect: (color: string) => void}>(({
  color,
  selectedColor,
  onSelect
}) => (
  <button
    onClick={() => onSelect(color.value)}
    className={`reader-button w-6 h-6 p-0 border-2 flex items-center justify-center transition-transform hover:scale-110 ${
      selectedColor === color.value ? 'border-current' : 'border-opacity-50'
    }`}
    title={color.name}
  >
    <div className={`w-5 h-5 rounded ${color.class}`} />
  </button>
))

ColorButton.displayName = 'ColorButton'

// Main HighlightTool component with optimizations
export const HighlightTool = memo<HighlightToolProps>(({ 
  text,
  contentId,
  position,
  onHighlight,
  onBroadcastHighlight
}) => {
  const [selectedColor, setSelectedColor] = useState('yellow')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  const { readerTheme } = useTheme()
  const isDark = readerTheme === 'dark'

  const handleSaveHighlight = useCallback(async () => {
    setSaving(true)
    try {
      const result = await apiClient.createHighlight({
        contentId,
        text,
        color: selectedColor,
        note: note.trim() || undefined,
        position: { x: position.x, y: position.y }
      })

      if (onBroadcastHighlight) {
        onBroadcastHighlight({
          contentId,
          text,
          color: selectedColor,
          position: { x: position.x, y: position.y },
          note: note.trim() || undefined,
          highlightId: result?.data?.id || result?.id
        })
      }
      onHighlight()
    } catch (error) {
      console.error('Failed to save highlight:', error)
    } finally {
      setSaving(false)
    }
  }, [contentId, text, selectedColor, note, position, onBroadcastHighlight, onHighlight])

  const handleColorSelect = useCallback((color: string) => {
    setSelectedColor(color)
  }, [])

  const containerClass = `fixed z-50 rounded-xl shadow-2xl border p-4 w-80 transition-all duration-200 animate-in slide-in-from-top-2 fade-in reader-content-bg`
  const labelClass = `mb-2 text-sm`
  const selectedClass = `text-sm p-2 rounded max-h-20 overflow-y-auto reader-input`
  const cancelBtnClass = `px-3 py-2 rounded-md text-sm transition-all duration-200 reader-button`
  const saveBtnClass = `flex-1 px-3 py-2 rounded-md text-sm reader-button-primary`

  return (
    <div
      className={containerClass}
      style={{
        left: Math.min(position.x, window.innerWidth - 320),
        top: position.y - 10
      }}
    >
      <div className="mb-3">
        <p className={labelClass}>Selected text:</p>
        <p className={selectedClass}>
          "{text}"
        </p>
      </div>

      <div className="mb-3">
        <p className="text-sm font-medium mb-2">Highlight Color:</p>
        <div className="flex gap-2">
          {HIGHLIGHT_COLORS.map((color) => (
            <ColorButton
              key={color.value}
              color={color}
              selectedColor={selectedColor}
              onSelect={handleColorSelect}
            />
          ))}
        </div>
      </div>

      <div className="mb-4">
        <label className="block text-sm font-medium mb-1">
          Note (optional):
        </label>
        <textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full px-3 py-2 border rounded-md text-sm resize-none transition-all duration-200 focus:outline-none reader-input"
          rows={2}
          placeholder="Add a note to this highlight..."
        />
      </div>

      <div className="flex gap-2">
        <button
          onClick={handleSaveHighlight}
          disabled={saving}
          className={saveBtnClass}
        >
          {saving ? 'Saving...' : 'Save Highlight'}
        </button>
        <button
          onClick={onHighlight}
          className={cancelBtnClass}
        >
          Cancel
        </button>
      </div>
    </div>
  )
})

HighlightTool.displayName = 'HighlightTool'