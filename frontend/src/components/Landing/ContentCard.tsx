'use client'

import Link from 'next/link'
import { Clock, User, TrendingUp } from 'lucide-react'
import { GenericCover } from './GenericCovers'

interface ContentCardProps {
  id: string
  title: string
  author: string
  description: string
  readTime: number
  coverImage?: string
  contentType?: 'BOOK' | 'ARTICLE' | 'NEWSLETTER'
  trending?: boolean
  featured?: boolean
}

export function ContentCard({ 
  id, 
  title, 
  author, 
  description, 
  readTime, 
  coverImage, 
  contentType = 'ARTICLE',
  trending, 
  featured 
}: ContentCardProps) {
  return (
    <Link href={`/content/${id}?from=home`} className="group">
      <div className="relative bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden hover:shadow-lg dark:hover:shadow-gray-900/20 transition-all duration-300 hover:-translate-y-1">
        {trending && (
          <div className="absolute top-3 right-3 z-10 bg-red-500 text-white px-2 py-1 rounded-full text-xs font-medium flex items-center gap-1">
            <TrendingUp className="w-3 h-3" />
            Trending
          </div>
        )}
        
        {featured && (
          <div className="absolute top-3 left-3 z-10 bg-amber-500 text-white px-2 py-1 rounded-full text-xs font-medium">
            Editor's Pick
          </div>
        )}

        <div className="aspect-[3/4] relative overflow-hidden">
          {coverImage && coverImage !== '/images/covers/default-book.svg' ? (
            <img 
              src={coverImage} 
              alt={title}
              className="w-full h-full object-contain bg-gray-100 dark:bg-gray-800 group-hover:scale-105 transition-transform duration-300"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                e.currentTarget.nextElementSibling?.classList.remove('hidden');
              }}
            />
          ) : null}
          <GenericCover 
            type={contentType}
            title={title}
            className={`w-full h-full group-hover:scale-105 transition-transform duration-300 ${coverImage && coverImage !== '/images/covers/default-book.svg' ? 'hidden' : ''}`}
          />
        </div>

        <div className="p-3 sm:p-4">
          <h3 className="font-semibold text-sm sm:text-base text-gray-900 dark:text-white line-clamp-2 mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors leading-tight">
            {title}
          </h3>
          
          <p className="text-xs sm:text-sm text-gray-600 dark:text-gray-300 line-clamp-2 mb-3 leading-relaxed">
            {description}
          </p>
          
          <div className="flex flex-col xs:flex-row xs:items-center xs:justify-between gap-1 xs:gap-0 text-xs text-gray-500 dark:text-gray-400">
            <div className="flex items-center gap-1 truncate">
              <User className="w-3 h-3 flex-shrink-0" />
              <span className="truncate">{author}</span>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <Clock className="w-3 h-3" />
              {readTime} min
            </div>
          </div>
        </div>
      </div>
    </Link>
  )
}