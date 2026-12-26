import { useEffect, useRef, useState } from 'react'
import { ChevronDown, LogOut } from 'lucide-react'
import { type AuthUser } from '../api/auth'

interface ProfileMenuProps {
  user: AuthUser
  onSignOut: () => void
}

const getInitials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || 'OP'

export function ProfileMenu({ user, onSignOut }: ProfileMenuProps) {
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  return (
    <div className="profile-menu" ref={menuRef}>
      <button
        type="button"
        className="profile-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Open operator menu"
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="profile-avatar" aria-hidden="true">
          {getInitials(user.name)}
        </span>
        <span className="profile-trigger__name">{user.name}</span>
        <ChevronDown size={13} aria-hidden="true" />
      </button>

      {open && (
        <div className="profile-popover" role="menu">
          <div className="profile-popover__header">
            <div className="profile-popover__name">{user.name}</div>
            <div className="profile-popover__email">{user.email}</div>
            <span className="profile-popover__role">{user.role}</span>
          </div>
          <button
            type="button"
            role="menuitem"
            className="profile-popover__item"
            onClick={() => {
              setOpen(false)
              onSignOut()
            }}
          >
            <LogOut size={15} aria-hidden="true" />
            Sign out
          </button>
        </div>
      )}
    </div>
  )
}
