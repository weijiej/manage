'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  BookOpen,
  ClipboardList,
  GraduationCap,
  FileText,
  Users,
  CalendarRange,
  Building2,
  CalendarDays,
} from 'lucide-react'
import SignOutButton from './sign-out-button'

const navItems = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/semesters', label: 'Semesters', icon: CalendarRange },
  { href: '/classes', label: 'Classes', icon: BookOpen },
  { href: '/assignments', label: 'Assignments', icon: ClipboardList },
  { href: '/exams', label: 'Exams', icon: GraduationCap },
  { href: '/notes', label: 'Notes', icon: FileText },
  { href: '/teachers', label: 'Teachers', icon: Users },
  { href: '/organizations', label: 'Organizations', icon: Building2 },
  { href: '/events', label: 'Events', icon: CalendarDays },
]

export default function Sidebar({ fullName }: { fullName: string }) {
  const pathname = usePathname()
  const initials = fullName
    .split(' ')
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <aside className="flex h-screen w-56 shrink-0 flex-col border-r border-border bg-sidebar">
      {/* Logo */}
      <div className="border-b border-border px-5 py-4">
        <span className="text-sm font-semibold text-sidebar-foreground">
          Management
        </span>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto px-2 py-3 space-y-0.5">
        {navItems.map(({ href, label, icon: Icon }) => {
          const active =
            pathname === href || pathname.startsWith(href + '/')
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                active
                  ? 'bg-sidebar-accent text-sidebar-accent-foreground'
                  : 'text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {label}
            </Link>
          )
        })}
      </nav>

      {/* User */}
      <div className="border-t border-border px-2 py-3 space-y-0.5">
        <div className="flex items-center gap-2.5 px-3 py-2">
          <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground">
            {initials || '?'}
          </div>
          <span className="truncate text-sm text-sidebar-foreground">
            {fullName}
          </span>
        </div>
        <SignOutButton />
      </div>
    </aside>
  )
}
