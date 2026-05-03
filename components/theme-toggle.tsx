'use client'

import { Moon, Sun, Monitor } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTheme } from 'next-themes'

const options = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
  { value: 'system', label: 'System', icon: Monitor },
] as const

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  return (
    <div className="flex items-center gap-1 rounded-full border border-[var(--border)] bg-white/85 p-1 shadow-[var(--shadow-soft)] backdrop-blur dark:bg-[var(--card)]/90">
      {options.map((option) => {
        const Icon = option.icon
        const active = mounted && theme === option.value
        return (
          <button
            key={option.value}
            aria-label={`Switch to ${option.label.toLowerCase()} mode`}
            className={`flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold transition ${
              active
                ? 'bg-[var(--brand-ink)] text-white'
                : 'text-[var(--muted-foreground)] hover:bg-[var(--surface-subtle)] hover:text-[var(--foreground)]'
            }`}
            onClick={() => setTheme(option.value)}
            type="button"
          >
            <Icon className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{option.label}</span>
          </button>
        )
      })}
    </div>
  )
}
