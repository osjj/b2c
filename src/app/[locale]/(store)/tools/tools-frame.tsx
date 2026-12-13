'use client'
import { useToolCopy } from '@/i18n/use-tool-copy'

import { Link, usePathname } from '@/i18n/navigation'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Calculator, ChevronDown, ChevronRight, Hand, HardHat, LayoutGrid, Pause, Play, Ruler, ScanLine, Sparkles, Stamp, TableProperties } from 'lucide-react'
import styles from './tools-theme.module.css'
import { ToolsBackgroundPattern } from './tools-background-pattern'

const LINKS = [
  { href: '/tools', title: 'All tools', icon: LayoutGrid, shortLabel: 'allTools' },
  { href: '/tools/ppe-logo-preview', shortLabel: 'logoPreview', title: 'Logo preview', icon: Stamp },
  { href: '/tools/ppe-calculator', shortLabel: 'toolNavPlan', title: 'Quantity planner', icon: Calculator },
  { href: '/tools/footwear-size-allocation', shortLabel: 'toolNavBulk', title: 'Bulk footwear sizes', icon: TableProperties },
  { href: '/tools/compliance-checker', shortLabel: 'toolNavBootLabels', title: 'Footwear labels', icon: ScanLine },
  { href: '/tools/glove-marking-decoder', shortLabel: 'toolNavGloves', title: 'Glove markings', icon: Hand },
  { href: '/tools/size-guide', shortLabel: 'toolNavSizeGuide', title: 'Boot sizes', icon: Ruler },
  { href: '/tools/hard-hat-class-decoder', shortLabel: 'toolNavHats', title: 'Hard hat classes', icon: HardHat },
  { href: '/tools/ai-quote', shortLabel: 'toolNavAiQuote', title: 'AI quote', icon: Sparkles },
] as const

function ToolSwitcher({ pathname, motionControl }: { pathname: string; motionControl: ReactNode }) {
  const { labels, text } = useToolCopy()
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)

  return (
    <div className={styles.switcher} onKeyDown={event => {
      if (event.key === 'Escape' && open) {
        setOpen(false)
        trigger.current?.focus()
      }
    }}>
      <Link className={styles.allTools} href="/tools"><LayoutGrid size={17} aria-hidden="true" />{labels.allTools}</Link>
      <button ref={trigger} type="button" aria-expanded={open} aria-controls="tools-switcher"
        className={styles.switchToggle} onClick={() => setOpen(!open)}>
        {labels.switchProcurementTool}<ChevronDown size={15} aria-hidden="true" />
      </button>
      <nav id="tools-switcher" className={styles.switchLinks} aria-label={labels.procurementTools} data-expanded={open}>
        {LINKS.slice(1).map(({ href, shortLabel, title, icon: Icon }) => (
            <Link key={href} href={href} onClick={() => setOpen(false)}
              title={text(title)} aria-current={pathname === href ? 'page' : undefined}>
              <Icon size={16} aria-hidden="true" />{labels[shortLabel]}
            </Link>
        ))}
      </nav>
      {motionControl}
    </div>
  )
}

export function ToolsFrame({ children }: { children: ReactNode }) {
  const { labels, text } = useToolCopy()
  const pathname = usePathname()
  const workspace = pathname !== '/tools' && pathname !== '/tools/ai-quote'
  const frame = useRef<HTMLDivElement>(null)
  const [motionEnabled, setMotionEnabled] = useState(true)

  useEffect(() => {
    const root = frame.current
    if (!root) return
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const animations = new Set<Animation>()
    let inView = true
    const canMove = () => motionEnabled && !preference.matches && !document.hidden
    const updateActivity = () => {
      root.dataset.motion = canMove() && inView ? 'running' : 'paused'
      if (!canMove()) animations.forEach(animation => animation.cancel())
    }
    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      updateActivity()
    })
    visibility.observe(root)
    // Content remains readable before hydration and when motion is disabled.
    const reveal = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return
        reveal.unobserve(entry.target)
        if (!canMove()) return
        const animation = entry.target.animate(
          [{ opacity: 0.7, transform: 'translateY(12px)' }, { opacity: 1, transform: 'translateY(0)' }],
          { duration: 360, delay: Number(entry.target.getAttribute('data-tool-entry') || 0) * 35, easing: 'cubic-bezier(.2,.7,.2,1)' },
        )
        animations.add(animation)
        animation.finished.then(() => animations.delete(animation), () => animations.delete(animation))
      })
    }, { threshold: 0.08 })
    root.querySelectorAll('[data-tool-hero], [data-tool-entry], [data-tool-panel], [data-tool-results], [data-tool-reading]').forEach(node => reveal.observe(node))
    preference.addEventListener('change', updateActivity)
    document.addEventListener('visibilitychange', updateActivity)
    updateActivity()
    return () => {
      visibility.disconnect()
      reveal.disconnect()
      animations.forEach(animation => animation.cancel())
      preference.removeEventListener('change', updateActivity)
      document.removeEventListener('visibilitychange', updateActivity)
    }
  }, [pathname, motionEnabled])

  const motionControl = (
    <button
      type="button"
      className={styles.motionControl}
      onClick={() => setMotionEnabled(value => !value)}
      title={text(motionEnabled ? 'Pause decorative animations' : 'Enable decorative animations')}
      aria-pressed={!motionEnabled}
      aria-label={text(motionEnabled ? 'Pause decorative animations' : 'Enable decorative animations')}
    >
      {motionEnabled ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
      <span>{labels.motion} {text(motionEnabled ? 'on' : 'off')}</span>
    </button>
  )

  return (
    <div ref={frame} className={styles.frame} data-motion="paused" data-workspace={workspace ? pathname.split('/').pop() : undefined}>
      <div className={styles.atmosphere} aria-hidden="true">
        <div className={styles.grid} />
        <ToolsBackgroundPattern />
      </div>
      {pathname === '/tools' ? (
        <div className={styles.hubNavigation}>
          <nav aria-label={labels.breadcrumb} className={styles.breadcrumb}>
            <Link href="/">{labels.home}</Link>
            <ChevronRight size={12} aria-hidden="true" />
            <span aria-current="page">{labels.tools}</span>
          </nav>
          {motionControl}
        </div>
      ) : workspace ? (
        <ToolSwitcher key={pathname} pathname={pathname} motionControl={motionControl} />
      ) : (
        <div className={styles.navigation}>
          <div className={styles.navSurface}>
            <Link href="/tools" className={styles.navHeading}>
              <span className={styles.brandMark}><LayoutGrid size={19} aria-hidden="true" /></span>
              <span><strong>{labels.ppeWorkbench}</strong><small>{labels.toolsForYourNextOrder}</small></span>
            </Link>
            {motionControl}
            <nav className={styles.tabs} aria-label={labels.procurementTools}>
              {LINKS.map(({ href, title, icon: Icon }) => (
                <Link href={href} key={href} className={styles.toolLink} aria-current={pathname === href ? 'page' : undefined}>
                  <Icon size={16} className={styles.toolLinkIcon} aria-hidden="true" /><span>{text(title)}</span>
                </Link>
              ))}
            </nav>
          </div>
        </div>
      )}
      <div className={styles.content}>{children}</div>
    </div>
  )
}
