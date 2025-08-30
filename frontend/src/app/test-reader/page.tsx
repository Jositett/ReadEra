'use client'

import { UnifiedReaderNew } from '@/components/Reader/UnifiedReaderNew'

const mockContent = {
  id: 'test-content-1',
  title: 'Test Article: Reader Interface Redesign',
  content: `
    <h2>Welcome to the New Reader Interface</h2>
    <p>This is a test article to demonstrate the new reader interface with fixed modal positioning and improved user experience.</p>
    
    <h3>Key Features</h3>
    <ul>
      <li><strong>Fixed Settings Modal</strong> - No more unclickable or blurred modals</li>
      <li><strong>Auto-hiding Controls</strong> - Clean reading experience like Kindle</li>
      <li><strong>Proper Theme Support</strong> - Light, dark, and sepia themes</li>
      <li><strong>Typography Controls</strong> - Font size, line height, and more</li>
    </ul>
    
    <h3>Testing Instructions</h3>
    <p>To test the new interface:</p>
    <ol>
      <li>Click the settings button (gear icon) in the top-right corner</li>
      <li>Verify the modal opens properly and is clickable</li>
      <li>Try changing the theme, font size, and other settings</li>
      <li>Test the TTS controls in the top bar</li>
      <li>Scroll to see the auto-hiding behavior</li>
    </ol>
    
    <h3>Sample Content</h3>
    <p>Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.</p>
    
    <p>Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.</p>
    
    <blockquote>
      <p>"The new reader interface provides a much better user experience with proper modal positioning and modern design patterns."</p>
    </blockquote>
    
    <p>Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo.</p>
    
    <h3>Conclusion</h3>
    <p>The redesigned reader interface addresses all the critical issues identified in the original components while providing a modern, accessible, and performant reading experience.</p>
  `,
  author: { username: 'TestUser' },
  estimatedTime: 5,
  contentType: 'ARTICLE'
}

export default function TestReaderPage() {
  return <UnifiedReaderNew content={mockContent} />
}