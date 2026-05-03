import Image from 'next/image'
import Link from 'next/link'
import { cn } from '@/lib/utils'

type BrandLogoProps = {
  href?: string
  className?: string
  size?: 'sm' | 'md' | 'lg'
  theme?: 'default' | 'light'
  showTagline?: boolean
}

const sizeStyles = {
  sm: {
    wrapper: 'gap-3.5',
    frame: 'h-14 rounded-[1.15rem] px-3.5',
    image: 'h-8 w-auto object-contain',
    bubble: 'h-[1.65rem] min-w-[1.65rem] -right-1.5 -top-1.5 px-2 text-[0.6rem]',
    tagline: 'text-[11px]',
  },
  md: {
    wrapper: 'gap-4',
    frame: 'h-16 rounded-[1.3rem] px-4',
    image: 'h-9 w-auto object-contain',
    bubble: 'h-7 min-w-7 -right-2 -top-2 px-2 text-[0.62rem]',
    tagline: 'text-xs',
  },
  lg: {
    wrapper: 'gap-5',
    frame: 'h-[4.5rem] rounded-[1.5rem] px-[1.375rem]',
    image: 'h-11 w-auto object-contain',
    bubble: 'h-[2.15rem] min-w-[2.15rem] -right-2.5 -top-2.5 px-2.5 text-[0.7rem]',
    tagline: 'text-sm',
  },
} as const

function LogoContent({
  size = 'md',
  theme = 'default',
  showTagline = true,
}: Omit<BrandLogoProps, 'href' | 'className'>) {
  const styles = sizeStyles[size]
  const light = theme === 'light'

  return (
    <div className={cn('flex items-center', styles.wrapper)}>
      <div className="relative shrink-0">
        <div
          className={cn(
            'relative flex items-center overflow-hidden border shadow-[0_18px_40px_rgba(15,23,42,0.12)]',
            styles.frame,
            light
              ? 'border-white/15 bg-white/5 backdrop-blur'
              : 'border-[var(--border-strong)] bg-transparent dark:bg-transparent'
          )}
        >
          <Image
            alt="Zivuse logo"
            className={styles.image}
            height={120}
            priority
            src="/brand/zivuse-logo.png"
            width={520}
          />
        </div>

        <div
          className={cn(
            'brand-float absolute flex items-center justify-center rounded-full border font-black uppercase tracking-[0.22em] shadow-[0_18px_40px_rgba(37,99,235,0.24)]',
            styles.bubble,
            light
              ? 'border-white/20 bg-[linear-gradient(135deg,rgba(96,165,250,0.95),rgba(37,99,235,0.9))] text-white'
              : 'border-[var(--border)] bg-[linear-gradient(135deg,rgba(59,130,246,1),rgba(29,78,216,1))] text-white'
          )}
        >
          Z
        </div>
      </div>

      {showTagline ? (
        <p
          className={cn(
            'font-medium tracking-[0.18em] uppercase',
            styles.tagline,
            light ? 'text-white/72' : 'text-[var(--muted-foreground)]'
          )}
        >
          Application Workspace
        </p>
      ) : null}
    </div>
  )
}

export function BrandLogo(props: BrandLogoProps) {
  const { href, className, ...rest } = props

  if (href) {
    return (
      <Link className={className} href={href}>
        <LogoContent {...rest} />
      </Link>
    )
  }

  return (
    <div className={className}>
      <LogoContent {...rest} />
    </div>
  )
}
