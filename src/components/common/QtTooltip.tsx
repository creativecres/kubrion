import { useState, useRef, useEffect, ReactNode } from 'react'
import { createPortal } from 'react-dom'

export interface QtTooltipProps {
  title: string
  description?: string
  shortcut?: string
  placement?: 'bottom' | 'top' | 'right' | 'left'
  children: ReactNode
  className?: string
  delay?: number
}

export function QtTooltip({
  title,
  description,
  shortcut,
  placement = 'bottom',
  children,
  className = '',
  delay = 120,
}: QtTooltipProps) {
  const [visible, setVisible] = useState(false)
  const [coords, setCoords] = useState<{ top: number; left: number }>({ top: 0, left: 0 })
  const triggerRef = useRef<HTMLDivElement>(null)
  const timerRef = useRef<number | null>(null)

  const handleMouseEnter = () => {
    timerRef.current = window.setTimeout(() => {
      if (triggerRef.current) {
        const rect = triggerRef.current.getBoundingClientRect()
        const scrollX = window.scrollX || 0
        const scrollY = window.scrollY || 0

        let top = 0
        let left = 0

        if (placement === 'bottom') {
          top = rect.bottom + scrollY + 6
          left = rect.left + scrollX + rect.width / 2
        } else if (placement === 'top') {
          top = rect.top + scrollY - 6
          left = rect.left + scrollX + rect.width / 2
        } else if (placement === 'right') {
          top = rect.top + scrollY + rect.height / 2
          left = rect.right + scrollX + 6
        } else {
          top = rect.top + scrollY + rect.height / 2
          left = rect.left + scrollX - 6
        }

        setCoords({ top, left })
        setVisible(true)
      }
    }, delay)
  }

  const handleMouseLeave = () => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    setVisible(false)
  }

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current)
    }
  }, [])

  return (
    <div
      ref={triggerRef}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`inline-flex shrink-0 ${className}`}
    >
      {children}
      {visible &&
        createPortal(
          <div
            style={{
              position: 'fixed',
              top: placement === 'top' ? undefined : `${coords.top}px`,
              bottom: placement === 'top' ? `${window.innerHeight - coords.top}px` : undefined,
              left: `${Math.max(12, Math.min(window.innerWidth - 290, coords.left - 120))}px`,
              pointerEvents: 'none',
              zIndex: 99999,
            }}
            className="animate-in fade-in zoom-in-95 duration-100 max-w-[280px] min-w-[200px] bg-[#161922] border border-blue-500/60 shadow-2xl rounded-md p-2 text-left select-none drop-shadow-xl"
          >
            {/* Header: Título y Atajo */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-700/80 pb-1 mb-1.5">
              <span className="font-bold text-xs text-white leading-tight flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-400 inline-block" />
                {title}
              </span>
              {shortcut && (
                <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-mono text-[10px] font-bold tracking-wider shrink-0">
                  {shortcut}
                </span>
              )}
            </div>

            {/* Cuerpo: Función en el flujo de trabajo */}
            {description && (
              <p className="text-[11px] text-slate-300 leading-snug">
                <span className="text-blue-400 font-semibold">Función: </span>
                {description}
              </p>
            )}
          </div>,
          document.body
        )}
    </div>
  )
}

