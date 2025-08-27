'use client'

import { Users, Wifi, WifiOff } from 'lucide-react'

interface CollaborationUser {
  id: string
  name: string
  avatar?: string
  color: string
}

interface CollaborationIndicatorsProps {
  users: CollaborationUser[]
  isConnected: boolean
}

export function CollaborationIndicators({ users, isConnected }: CollaborationIndicatorsProps) {
  const colors = [
    'bg-red-500',
    'bg-blue-500', 
    'bg-green-500',
    'bg-yellow-500',
    'bg-purple-500',
    'bg-pink-500',
    'bg-indigo-500',
    'bg-orange-500'
  ]

  return (
    <div className="flex items-center gap-2 px-3 py-2 bg-muted/50 rounded-lg">
      <div className="flex items-center gap-1">
        {isConnected ? (
          <Wifi className="h-4 w-4 text-green-600" />
        ) : (
          <WifiOff className="h-4 w-4 text-red-600" />
        )}
        <span className="text-xs text-muted-foreground">
          {isConnected ? 'Connected' : 'Offline'}
        </span>
      </div>

      {users.length > 0 && (
        <>
          <div className="w-px h-4 bg-border" />
          <div className="flex items-center gap-1">
            <Users className="h-4 w-4 text-muted-foreground" />
            <span className="text-xs text-muted-foreground">
              {users.length} editing
            </span>
          </div>
          
          <div className="flex -space-x-1">
            {users.slice(0, 3).map((user, index) => (
              <div
                key={user.id}
                className={`w-6 h-6 rounded-full border-2 border-background flex items-center justify-center text-xs font-medium text-white ${
                  colors[index % colors.length]
                }`}
                title={user.name}
              >
                {user.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  user.name.charAt(0).toUpperCase()
                )}
              </div>
            ))}
            {users.length > 3 && (
              <div className="w-6 h-6 rounded-full border-2 border-background bg-gray-500 flex items-center justify-center text-xs font-medium text-white">
                +{users.length - 3}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}