'use client'

import React, { useState, useCallback, memo, useEffect, useRef } from 'react'
import { ModalPortal } from './ModalPortal'

interface ReaderSettingsProps {
  fontSize: number
  setFontSize?: (size: number) => void
  lineHeight: number
  setLineHeight?: (height: number) => void
  theme: string
  setTheme?: (theme: string) => void
  fontFamily: string
  setFontFamily?: (family: string) => void
  fontWeight: string
  setFontWeight?: (weight: string) => void
  textAlign: string
  setTextAlign?: (align: string) => void
  letterSpacing: number
  setLetterSpacing?: (spacing: number) => void
  margin: number
  setMargin?: (margin: number) => void
}

const ThemeButton = memo<{
  themeName: string
  isSelected: boolean
  color: string
  bgColor: string
  onClick: () => void
}>(({ themeName, isSelected, color, bgColor, onClick }) => (
  <button
    onClick={onClick}
    className={`reader-button p-3 rounded-lg border-2 transition-all duration-300 hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-500/60 focus:ring-offset-2 flex flex-col items-center gap-1 group ${
      isSelected
        ? 'reader-button-primary border-blue-500'
        : 'border-opacity-50'
    }`}
  >
    <div className={`w-4 h-4 rounded-full shadow-md ${bgColor}`}></div>
    <span className="font-medium text-xs">{themeName}</span>
  </button>
))

ThemeButton.displayName = 'ThemeButton'

const AlignmentButton = memo<{
  align: string
  label: string
  isSelected: boolean
  onClick: () => void
}>(({ align, label, isSelected, onClick }) => (
  <button
    onClick={onClick}
    className={`reader-button p-2 rounded border text-xs transition-all duration-200 hover:scale-105 active:scale-95 focus:outline-none focus:ring-2 focus:ring-blue-500/60 ${
      isSelected ? 'reader-button-primary border-blue-500' : 'border-opacity-50'
    }`}
  >
    {label}
  </button>
))

AlignmentButton.displayName = 'AlignmentButton'

// Settings content component for reuse
const SettingsContent = memo<ReaderSettingsProps>((props) => {
  const isDark = props.theme === 'dark'
  const handleThemeSelect = useCallback((themeValue: string) => {
    props.setTheme?.(themeValue)
  }, [props])

  const handleAlignmentSelect = useCallback((alignValue: string) => {
    props.setTextAlign?.(alignValue)
  }, [props])

  return (
    <>
      <div>
        <label className="block text-sm font-medium mb-3">
          Font Size: <span className={`${isDark ? 'text-blue-400' : 'text-blue-600'} font-bold`}>{props.fontSize}px</span>
        </label>
        <input
          type="range"
          min="12"
          max="32"
          value={props.fontSize}
          onChange={(e) => props.setFontSize?.(Number(e.target.value))}
          className={`w-full h-2 rounded-lg appearance-none cursor-pointer slider ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`}
        />
        <div className={`flex justify-between text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'} mt-1`}>
          <span>12px</span>
          <span>32px</span>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-3">
          Line Height: <span className={`${isDark ? 'text-blue-400' : 'text-blue-600'} font-bold`}>{props.lineHeight}</span>
        </label>
        <input
          type="range"
          min="1.2"
          max="3.0"
          step="0.1"
          value={props.lineHeight}
          onChange={(e) => props.setLineHeight?.(Number(e.target.value))}
          className={`w-full h-2 rounded-lg appearance-none cursor-pointer slider ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`}
        />
        <div className={`flex justify-between text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'} mt-1`}>
          <span>Tight</span>
          <span>Loose</span>
        </div>
      </div>

      <div>
  <label className={`block text-sm font-medium mb-3 ${isDark ? 'text-gray-300' : ''}`}>Font Family</label>
        <select
          value={props.fontFamily}
          onChange={(e) => props.setFontFamily?.(e.target.value)}
          className="reader-input w-full p-2 border rounded-lg text-sm"
        >
          <option value="Inter">Inter (Default)</option>
          <option value="Georgia">Georgia</option>
          <option value="Times New Roman">Times New Roman</option>
          <option value="Arial">Arial</option>
          <option value="Helvetica">Helvetica</option>
          <option value="Roboto">Roboto</option>
          <option value="Open Sans">Open Sans</option>
          <option value="Lora">Lora</option>
          <option value="Merriweather">Merriweather</option>
          <option value="Crimson Text">Crimson Text</option>
        </select>
      </div>

      <div>
  <label className={`block text-sm font-medium mb-3 ${isDark ? 'text-gray-300' : ''}`}>Font Weight</label>
        <select
          value={props.fontWeight}
          onChange={(e) => props.setFontWeight?.(e.target.value)}
          className="reader-input w-full p-2 border rounded-lg text-sm"
        >
          <option value="300">Light (300)</option>
          <option value="400">Normal (400)</option>
          <option value="500">Medium (500)</option>
          <option value="600">Semi Bold (600)</option>
          <option value="700">Bold (700)</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium mb-3">
          Letter Spacing: <span className={`${isDark ? 'text-blue-400' : 'text-blue-600'} font-bold`}>{props.letterSpacing}px</span>
        </label>
        <input
          type="range"
          min="-1"
          max="3"
          step="0.1"
          value={props.letterSpacing}
          onChange={(e) => props.setLetterSpacing?.(Number(e.target.value))}
          className={`w-full h-2 rounded-lg appearance-none cursor-pointer slider ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`}
        />
        <div className={`flex justify-between text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'} mt-1`}>
          <span>Tight</span>
          <span>Wide</span>
        </div>
      </div>
      
      <div>
        <label className="block text-sm font-medium mb-3">
          Margin: <span className={`${isDark ? 'text-blue-400' : 'text-blue-600'} font-bold`}>{(props.margin * 10).toFixed(0)}px</span>
        </label>
        <input
          type="range"
          min="0"
          max="5"
          step="0.5"
          value={props.margin}
          onChange={(e) => props.setMargin?.(Number(e.target.value))}
          className={`w-full h-2 rounded-lg appearance-none cursor-pointer slider ${isDark ? 'bg-gray-700' : 'bg-gray-200'}`}
        />
        <div className={`flex justify-between text-xs ${isDark ? 'text-gray-400' : 'text-gray-500'} mt-1`}>
          <span>Narrow</span>
          <span>Wide</span>
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-3">Text Alignment</label>
        <div className="grid grid-cols-3 gap-2">
          <AlignmentButton
            align="left"
            label="Left"
            isSelected={props.textAlign === 'left'}
            onClick={() => handleAlignmentSelect('left')}
          />
          <AlignmentButton
            align="center"
            label="Center"
            isSelected={props.textAlign === 'center'}
            onClick={() => handleAlignmentSelect('center')}
          />
          <AlignmentButton
            align="justify"
            label="Justify"
            isSelected={props.textAlign === 'justify'}
            onClick={() => handleAlignmentSelect('justify')}
          />
        </div>
      </div>

      <div>
    <label className={`block text-sm font-medium mb-3 ${isDark ? 'text-gray-300' : ''}`}>Theme</label>
        <div className="grid grid-cols-3 gap-2">
          <ThemeButton
            themeName="Light"
            isSelected={props.theme === 'light'}
            color="text-blue-700"
            bgColor="bg-white"
            onClick={() => handleThemeSelect('light')}
          />
          <ThemeButton
            themeName="Sepia"
            isSelected={props.theme === 'sepia'}
            color="text-amber-700"
            bgColor="bg-amber-100"
            onClick={() => handleThemeSelect('sepia')}
          />
          <ThemeButton
            themeName="Dark"
            isSelected={props.theme === 'dark'}
      color="text-blue-700"
            bgColor="bg-gray-800"
            onClick={() => handleThemeSelect('dark')}
          />
        </div>
      </div>
    </>
  )
})

SettingsContent.displayName = 'SettingsContent'

// Compact settings content for mobile modal
const CompactSettingsContent = memo<ReaderSettingsProps>((props) => {
  const handleThemeSelect = useCallback((themeValue: string) => {
    props.setTheme?.(themeValue)
  }, [props])

  const handleAlignmentSelect = useCallback((alignValue: string) => {
    props.setTextAlign?.(alignValue)
  }, [props])

  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium mb-2">
            Font Size: <span className="font-bold text-blue-600">{props.fontSize}px</span>
          </label>
          <input
            type="range"
            min="12"
            max="32"
            value={props.fontSize}
            onChange={(e) => props.setFontSize?.(Number(e.target.value))}
            className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
          />
        </div>

        <div>
          <label className="block text-xs font-medium mb-2">
            Line Height: <span className="font-bold text-blue-600">{props.lineHeight}</span>
          </label>
          <input
            type="range"
            min="1.2"
            max="3.0"
            step="0.1"
            value={props.lineHeight}
            onChange={(e) => props.setLineHeight?.(Number(e.target.value))}
            className="w-full h-1 bg-gray-200 rounded-lg appearance-none cursor-pointer"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium mb-2">Theme</label>
        <div className="grid grid-cols-3 gap-2">
          <ThemeButton
            themeName="Light"
            isSelected={props.theme === 'light'}
            color="text-blue-700"
            bgColor="bg-white"
            onClick={() => handleThemeSelect('light')}
          />
          <ThemeButton
            themeName="Sepia"
            isSelected={props.theme === 'sepia'}
            color="text-amber-700"
            bgColor="bg-amber-100"
            onClick={() => handleThemeSelect('sepia')}
          />
          <ThemeButton
            themeName="Dark"
            isSelected={props.theme === 'dark'}
            color="text-blue-700"
            bgColor="bg-gray-800"
            onClick={() => handleThemeSelect('dark')}
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-medium mb-2">Text Alignment</label>
        <div className="grid grid-cols-3 gap-2">
          <AlignmentButton
            align="left"
            label="Left"
            isSelected={props.textAlign === 'left'}
            onClick={() => handleAlignmentSelect('left')}
          />
          <AlignmentButton
            align="center"
            label="Center"
            isSelected={props.textAlign === 'center'}
            onClick={() => handleAlignmentSelect('center')}
          />
          <AlignmentButton
            align="justify"
            label="Justify"
            isSelected={props.textAlign === 'justify'}
            onClick={() => handleAlignmentSelect('justify')}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-medium mb-2">Font Family</label>
          <select
            value={props.fontFamily}
            onChange={(e) => props.setFontFamily?.(e.target.value)}
            className="reader-input w-full p-2 border rounded text-xs"
          >
            <option value="Inter">Inter</option>
            <option value="Georgia">Georgia</option>
            <option value="Times New Roman">Times</option>
            <option value="Arial">Arial</option>
            <option value="Roboto">Roboto</option>
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium mb-2">Font Weight</label>
          <select
            value={props.fontWeight}
            onChange={(e) => props.setFontWeight?.(e.target.value)}
            className="reader-input w-full p-2 border rounded text-xs"
          >
            <option value="300">Light</option>
            <option value="400">Normal</option>
            <option value="500">Medium</option>
            <option value="600">Semi Bold</option>
            <option value="700">Bold</option>
          </select>
        </div>
      </div>
    </>
  )
})

CompactSettingsContent.displayName = 'CompactSettingsContent'

export const ReaderSettings = memo<ReaderSettingsProps>((props) => {
  const [isOpen, setIsOpen] = useState(false)

  // Local UI state to avoid spamming parent setters on every change
  const [localFontSize, setLocalFontSize] = useState(props.fontSize)
  const [localLineHeight, setLocalLineHeight] = useState(props.lineHeight)
  const [localFontFamily, setLocalFontFamily] = useState(props.fontFamily)
  const [localFontWeight, setLocalFontWeight] = useState(props.fontWeight)
  const [localTextAlign, setLocalTextAlign] = useState(props.textAlign)
  const [localLetterSpacing, setLocalLetterSpacing] = useState(props.letterSpacing)
  const [localMargin, setLocalMargin] = useState(props.margin)

  const fontSizeTimer = useRef<number | undefined>()
  const lineHeightTimer = useRef<number | undefined>()
  const letterSpacingTimer = useRef<number | undefined>()
  const marginTimer = useRef<number | undefined>()

  // Keep local state in sync when props change (e.g., external updates)
  useEffect(() => setLocalFontSize(props.fontSize), [props.fontSize])
  useEffect(() => setLocalLineHeight(props.lineHeight), [props.lineHeight])
  useEffect(() => setLocalFontFamily(props.fontFamily), [props.fontFamily])
  useEffect(() => setLocalFontWeight(props.fontWeight), [props.fontWeight])
  useEffect(() => setLocalTextAlign(props.textAlign), [props.textAlign])
  useEffect(() => setLocalLetterSpacing(props.letterSpacing), [props.letterSpacing])
  useEffect(() => setLocalMargin(props.margin), [props.margin])

  // Debounced sync helpers
  const debounceSync = (timerRef: React.MutableRefObject<number | undefined>, cb: () => void, delay = 250) => {
    if (timerRef.current) window.clearTimeout(timerRef.current)
    timerRef.current = window.setTimeout(cb, delay) as unknown as number
  }

  const handleThemeSelect = useCallback((themeValue: string) => {
    // Theme should apply immediately for preview
    props.setTheme?.(themeValue)
  }, [props])

  const handleAlignmentSelect = useCallback((alignValue: string) => {
    setLocalTextAlign(alignValue)
    props.setTextAlign?.(alignValue)
  }, [props])

  // Handlers that update local state immediately and debounce parent updates
  const onFontSizeChange = (val: number) => {
    setLocalFontSize(val)
    debounceSync(fontSizeTimer, () => props.setFontSize?.(val))
  }

  const onLineHeightChange = (val: number) => {
    setLocalLineHeight(val)
    debounceSync(lineHeightTimer, () => props.setLineHeight?.(val))
  }

  const onLetterSpacingChange = (val: number) => {
    setLocalLetterSpacing(val)
    debounceSync(letterSpacingTimer, () => props.setLetterSpacing?.(val))
  }

  const onMarginChange = (val: number) => {
    setLocalMargin(val)
    debounceSync(marginTimer, () => props.setMargin?.(val))
  }

  return (
    <>
      {/* Settings Sidebar - Desktop */}
      <div className="hidden xl:block fixed right-4 top-4 bottom-4 w-80 z-40">
        <div className="h-full rounded-xl border backdrop-blur-md shadow-xl transition-all duration-300 reader-settings-modal">
          <div className="p-6 h-full overflow-y-auto">
            <div className="flex items-center gap-2 mb-6">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
              </svg>
              <h3 className="font-semibold text-lg">Settings</h3>
            </div>
            <div className="space-y-6">
              <SettingsContent
                fontSize={localFontSize}
                setFontSize={(v) => onFontSizeChange(v)}
                lineHeight={localLineHeight}
                setLineHeight={(v) => onLineHeightChange(v)}
                theme={props.theme}
                setTheme={props.setTheme}
                fontFamily={localFontFamily}
                setFontFamily={(v) => { setLocalFontFamily(v); props.setFontFamily?.(v) }}
                fontWeight={localFontWeight}
                setFontWeight={(v) => { setLocalFontWeight(v); props.setFontWeight?.(v) }}
                textAlign={localTextAlign}
                setTextAlign={(v) => handleAlignmentSelect(v)}
                letterSpacing={localLetterSpacing}
                setLetterSpacing={(v) => onLetterSpacingChange(v)}
                margin={localMargin}
                setMargin={(v) => onMarginChange(v)}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Settings Button - Inline for top bar */}
      <button
        onClick={() => setIsOpen(true)}
        className="reader-button p-2 rounded-lg transition-all duration-200 hover:scale-105 active:scale-95 xl:hidden"
        title="Settings"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
        </svg>
      </button>

      {/* Settings Modal - Compact */}
      <ModalPortal isOpen={isOpen} onClose={() => setIsOpen(false)} wrapperClassName={`reader-theme-container reader-theme-${props.theme}`}>
        <div className="rounded-xl shadow-xl border p-4 transition-all duration-200 max-h-[80vh] overflow-y-auto reader-settings-modal">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-medium text-base">Settings</h3>
            <button
              onClick={() => setIsOpen(false)}
              className="reader-button p-1 rounded-lg transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

            <div className="space-y-4">
            <CompactSettingsContent
              fontSize={localFontSize}
              setFontSize={(v) => onFontSizeChange(v)}
              lineHeight={localLineHeight}
              setLineHeight={(v) => onLineHeightChange(v)}
              theme={props.theme}
              setTheme={props.setTheme}
              fontFamily={localFontFamily}
              setFontFamily={(v) => { setLocalFontFamily(v); props.setFontFamily?.(v) }}
              fontWeight={localFontWeight}
              setFontWeight={(v) => { setLocalFontWeight(v); props.setFontWeight?.(v) }}
              textAlign={localTextAlign}
              setTextAlign={(v) => handleAlignmentSelect(v)}
              letterSpacing={localLetterSpacing}
              setLetterSpacing={(v) => onLetterSpacingChange(v)}
              margin={localMargin}
              setMargin={(v) => onMarginChange(v)}
            />
          </div>
        </div>
      </ModalPortal>
    </>
  )
})

ReaderSettings.displayName = 'ReaderSettings'