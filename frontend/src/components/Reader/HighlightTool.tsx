'use client'

import React, { useState, useCallback, memo } from 'react'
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
    className={`w-6 h-6 rounded border-2 transition-colors hover:scale-110 ${
      selectedColor === color.value ? 'border-gray-800' : 'border-gray-300'
    }`}
    title={color.name}
  >
    <div className={`w-full h-full rounded ${color.class}`} />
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

  return (
    <div
      className="fixed z-50 bg-white dark:bg-gray-800 rounded-xl shadow-2xl border p-4 w-80 transition-all duration-200 animate-in slide-in-from-top-2 fade-in"
      style={{
        left: Math.min(position.x, window.innerWidth - 320),
        top: position.y - 10
      }}
    >
      <div className="mb-3">
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">Selected text:</p>
        <p className="text-sm bg-gray-100 dark:bg-gray-700 p-2 rounded max-h-20 overflow-y-auto">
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
          className="w-full px-3 py-2 border rounded-md text-sm resize-none transition-all duration-200 focus:ring-2 focus:ring-blue-500/60 focus:outline-none hover:border-blue-400"
          rows={2}
          placeholder="Add a note to this highlight..."
        />
      </div>

      <div className="flex gap-2">
        <button
          onClick={handleSaveHighlight}
          disabled={saving}
          className="flex-1 bg-blue-600 text-white px-3 py-2 rounded-md text-sm hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 transition-all duration-200 hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-500/60"
        >
          {saving ? 'Saving...' : 'Save Highlight'}
        </button>
        <button
          onClick={onHighlight}
          className="px-3 py-2 border rounded-md text-sm hover:bg-gray-50 active:bg-gray-100 transition-all duration-200 hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-gray-500/60"
        >
          Cancel
        </button>
      </div>
    </div>
  )
})

HighlightTool.displayName = 'HighlightTool'