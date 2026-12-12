import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react"

import { NAV_ITEMS } from "@/lib/constants"
import type { NavTab, Palette } from "@/lib/types"

interface AppHeaderProps {
  palette: Palette
  activeTab: NavTab
  health: "checking" | "online" | "offline"
  counts: { pods: number; categories: number; connections: number }
  onTogglePalette: () => void
  onNavigate: (tab: NavTab) => void
  onGoToOverview?: () => void
  onOpenNewPod: () => void
}

interface PodsInteractiveLogoProps {
  iconState: boolean
  onToggleIconState: () => void
}

const BASE_X = -35.26 // isometric base, matches the reference mark
const BASE_Y = -45
const SPRING_MS = 160 // how quickly the box settles back after release
const SWITCH_MS = 380 // length of the box to favicon switch

// Every class is prefixed with "pods-logo" so it can't collide with the app's own CSS.
const LOGO_STYLES = `
.pods-logo, .pods-logo * { box-sizing: border-box; }
.pods-logo {
  display: inline-flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
  color: inherit;
  text-align: left;
  border: 0;
  padding: 0;
  background: transparent;
  cursor: pointer;
}
.pods-logo__mark {
  position: relative;
  display: grid;
  width: 38px;
  height: 38px;
  flex: 0 0 38px;
  place-items: center;
  border: 1px solid rgba(14, 23, 36, 0.2);
  border-radius: 11px;
  background: #367ab5;
  box-shadow: 0 3px 0 rgba(14, 23, 36, 0.14);
  perspective: 500px;
  touch-action: none;
  cursor: grab;
  user-select: none;
  -webkit-user-select: none;
  transition: background 260ms ease, box-shadow 260ms ease, transform 240ms cubic-bezier(.22,.68,.28,1);
}
.pods-logo__mark--dragging { cursor: grabbing; }
.pods-logo:hover .pods-logo__mark { transform: translateY(-1px) rotate(-2deg); }
.pods-logo__favicon {
  position: absolute;
  inset: 0;
  width: 38px;
  height: 38px;
  border-radius: 11px;
  opacity: 0;
  object-fit: contain;
  pointer-events: none;
}
.pods-logo__cube {
  position: absolute;
  left: 50%;
  top: 50%;
  width: 26px;
  height: 26px;
  margin: -13px 0 0 -13px;
  transform-style: preserve-3d;
  transform: rotateX(-35.26deg) rotateY(-45deg);
  opacity: 1;
  pointer-events: none;
}
.pods-logo__face {
  position: absolute;
  inset: 0;
  border: 1px solid #0e1724;
  backface-visibility: hidden;
}
.pods-logo__face svg { display: block; width: 100%; height: 100%; }
.pods-logo__face--front  { background: #1b5488; transform: translateZ(13px); }
.pods-logo__face--back   { background: #1b5488; transform: rotateY(180deg) translateZ(13px); }
.pods-logo__face--right  { background: #506584; transform: rotateY(90deg) translateZ(13px); }
.pods-logo__face--left   { background: #506584; transform: rotateY(-90deg) translateZ(13px); }
.pods-logo__face--top    { background: #e5ebf2; transform: rotateX(90deg) translateZ(13px); }
.pods-logo__face--bottom { background: #506584; transform: rotateX(-90deg) translateZ(13px); }
.pods-logo--icon .pods-logo__mark,
.header.is-box .pods-logo__mark {
  background: transparent;
  border-color: transparent;
  box-shadow: none;
}
`

type DragState = { id: number; x: number; y: number; ox: number; oy: number; moved: boolean }

function PodsInteractiveLogo({ iconState, onToggleIconState }: PodsInteractiveLogoProps) {
  const markRef = useRef<HTMLSpanElement>(null)
  const cubeRef = useRef<HTMLSpanElement>(null)
  const faviconRef = useRef<SVGSVGElement>(null)

  // Read inside the animation loop. Keeping them in refs means the loop never restarts.
  const iconRef = useRef(iconState)
  const progressRef = useRef(iconState ? 1 : 0)
  const offsetRef = useRef({ x: 0, y: 0 })
  const dragRef = useRef<DragState | null>(null)
  const suppressClickRef = useRef(false)

  useEffect(() => {
    iconRef.current = iconState
  }, [iconState])

  // One animation loop for the lifetime of the component.
  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let lastTime: number | null = null
    let frameId = 0

    const frame = (now: number) => {
      if (lastTime === null) lastTime = now
      const dt = Math.min(now - lastTime, 100)
      lastTime = now

      const offset = offsetRef.current
      if (!dragRef.current) {
        const spring = 1 - Math.exp(-dt / SPRING_MS)
        offset.x -= offset.x * spring
        offset.y -= offset.y * spring
      }

      const target = iconRef.current ? 1 : 0
      if (reducedMotion) {
        progressRef.current = target
      } else {
        const step = dt / SWITCH_MS
        progressRef.current = target > progressRef.current
          ? Math.min(target, progressRef.current + step)
          : Math.max(target, progressRef.current - step)
      }
      const eased = 1 - Math.pow(1 - progressRef.current, 3)
      const reveal = Math.min(1, eased * 1.6)
      const sway = reducedMotion ? 0 : Math.sin(now / 900) * 10

      // Written straight to the DOM. Not passed as React style props, which would overwrite them.
      if (cubeRef.current) {
        cubeRef.current.style.opacity = String(1 - reveal)
        cubeRef.current.style.transform =
          `scale(${1 - 0.35 * eased}) rotateX(${BASE_X + offset.x + 90 * eased}deg) rotateY(${BASE_Y + sway + offset.y}deg)`
      }
      if (faviconRef.current) {
        faviconRef.current.style.opacity = String(reveal)
        faviconRef.current.style.transform =
          `rotateX(${-60 * (1 - eased)}deg) scale(${0.8 + 0.2 * eased})`
      }

      frameId = requestAnimationFrame(frame)
    }

    frameId = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(frameId) // StrictMode mounts twice in development
  }, [])

  const onPointerDown = (event: ReactPointerEvent<HTMLSpanElement>) => {
    if (iconRef.current) return
    const offset = offsetRef.current
    dragRef.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      ox: offset.x,
      oy: offset.y,
      moved: false,
    }
    markRef.current?.setPointerCapture(event.pointerId)
    markRef.current?.classList.add("pods-logo__mark--dragging")
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLSpanElement>) => {
    const drag = dragRef.current
    if (!drag || event.pointerId !== drag.id) return
    if (Math.abs(event.clientX - drag.x) + Math.abs(event.clientY - drag.y) > 4) drag.moved = true
    // No clamp: the box can be turned in any direction, including upside down.
    offsetRef.current.y = drag.oy + (event.clientX - drag.x) * 0.6
    offsetRef.current.x = drag.ox - (event.clientY - drag.y) * 0.6
  }

  const endDrag = (event: ReactPointerEvent<HTMLSpanElement>) => {
    const drag = dragRef.current
    if (!drag || event.pointerId !== drag.id) return
    suppressClickRef.current = drag.moved // a drag must not also count as a click
    dragRef.current = null
    markRef.current?.releasePointerCapture(event.pointerId)
    markRef.current?.classList.remove("pods-logo__mark--dragging")
  }

  // The brand is one button with the mark inside it, so there are no nested buttons.
  return (
    <>
      <style>{LOGO_STYLES}</style>
      <button
        type="button"
        className={`pods-logo${iconState ? " pods-logo--icon" : ""}`}
        aria-label={iconState
          ? "Pods icon. Click to return to the 3D box."
          : "Pods box. Drag to rotate. Click to switch to the icon."}
        onClick={() => {
          if (suppressClickRef.current) {
            suppressClickRef.current = false
            return
          }
          onToggleIconState()
        }}
      >
        <span
          ref={markRef}
          className="pods-logo__mark"
          aria-hidden={true}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
        >
          <svg ref={faviconRef} className="pods-logo__favicon" viewBox="20 20 160 160" aria-hidden="true">
            <rect x="20" y="20" width="160" height="160" rx="36" fill="#1B5488" />
            <g fill="none" stroke="#fff" strokeWidth="12" strokeLinecap="round">
              <path d="m70 70 60 10-30 50-30-60" />
            </g>
            <g fill="#fff">
              <circle cx="70" cy="70" r="16" />
              <circle cx="130" cy="80" r="16" />
              <rect x="89" y="119" width="22" height="22" />
            </g>
          </svg>

          <span ref={cubeRef} className="pods-logo__cube">
            <span className="pods-logo__face pods-logo__face--front">
              <svg viewBox="30 30 140 140" aria-hidden="true">
                <g fill="none" stroke="#0e1724" strokeWidth="14" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M70 70 130 80 100 130 70 70" />
                </g>
                <g fill="none" stroke="#fff" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M70 70 130 80 100 130 70 70" />
                </g>
                <g fill="#fff" stroke="#0e1724" strokeWidth="2">
                  <circle cx="70" cy="70" r="16" />
                  <circle cx="130" cy="80" r="16" />
                  <rect x="89" y="119" width="22" height="22" />
                </g>
              </svg>
            </span>
            <span className="pods-logo__face pods-logo__face--back" />
            <span className="pods-logo__face pods-logo__face--right" />
            <span className="pods-logo__face pods-logo__face--left" />
            <span className="pods-logo__face pods-logo__face--top" />
            <span className="pods-logo__face pods-logo__face--bottom" />
          </span>
        </span>

        <span className="wordmark">
          <strong>Pods</strong>
        </span>
      </button>
    </>
  )
}

export function AppHeader({
  palette,
  activeTab,
  health,
  counts,
  onTogglePalette,
  onNavigate,
  onOpenNewPod,
}: AppHeaderProps) {
  const [isBox, setIsBox] = useState(true)

  return (
    <header className={`header${isBox ? " is-box" : ""}`} id="header">
      <div className="header-inner">
        <div className="header-left">
          <PodsInteractiveLogo iconState={!isBox} onToggleIconState={() => setIsBox((value) => !value)} />

          <nav className="nav" aria-label="Primary">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={isActive ? "active" : ""}
                >
                  {item.label}
                </button>
              )
            })}
          </nav>
        </div>

        <div className="header-right">
          <div className="stats" aria-label="Workspace counts">
            <span>{counts.pods} pods</span>
            <span>{counts.categories} categories</span>
            <span>{counts.connections} OAuth active</span>
          </div>
          <div className="server" title={`Server ${health}`}>
            <i className="server-dot" />
            <span>{health}</span>
          </div>
          <button className="icon-button" type="button" aria-label="GitHub" title="GitHub">
            <svg className="icon-svg" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 3.5a8.5 8.5 0 0 0-2.69 16.56c.43.08.58-.19.58-.41v-1.6c-2.36.51-2.86-1.14-2.86-1.14-.39-1.01-.95-1.28-.95-1.28-.77-.53.06-.52.06-.52.85.06 1.3.87 1.3.87.75 1.29 1.97.92 2.45.7.08-.55.29-.92.54-1.13-1.88-.21-3.86-.94-3.86-4.18 0-.92.33-1.67.87-2.26-.09-.21-.38-1.07.08-2.23 0 0 .71-.23 2.34.86a8.1 8.1 0 0 1 4.26 0c1.63-1.09 2.34-.86 2.34-.86.46 1.16.17 2.02.08 2.23.54.59.87 1.34.87 2.26 0 3.25-1.98 3.97-3.87 4.18.3.26.57.77.57 1.56v2.31c0 .22.15.49.58.41A8.5 8.5 0 0 0 12 3.5Z" />
            </svg>
          </button>
          <button className="icon-button" type="button" aria-label="Settings" title="Settings">
            <svg className="icon-svg" viewBox="0 0 24 24" aria-hidden="true">
              <path d="m12 8.3.8-1.7 1.8.5.2 1.9 1.5 1.2 1.8-.5 1 1.6-1.3 1.4.2 1.9 1.5 1.1-.8 1.7-1.8-.5-1.5 1.2-.2 1.9-1.8.5-.8-1.7h-1.9l-.8 1.7-1.8-.5-.2-1.9-1.5-1.2-1.8.5-1-1.6 1.3-1.4-.2-1.9-1.5-1.1.8-1.7 1.8.5 1.5-1.2.2-1.9 1.8-.5.8 1.7H12Zm0 2.1a2.1 2.1 0 1 0 0 4.2 2.1 2.1 0 0 0 0-4.2Z" />
            </svg>
          </button>
          <button
            className="icon-button"
            type="button"
            onClick={onTogglePalette}
            aria-label={palette === "nl" ? "Switch to Nordic Dark" : "Switch to Nordic Light"}
            title={palette === "nl" ? "Switch to Nordic Dark" : "Switch to Nordic Light"}
          >
            <svg className="icon-svg" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20 15.2A8.5 8.5 0 0 1 8.8 4a8.5 8.5 0 1 0 11.2 11.2Z" />
            </svg>
          </button>
          <button className="primary-button" type="button" onClick={onOpenNewPod} title="New Pod">
            <svg className="primary-button-svg" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <span>New Pod</span>
          </button>
        </div>
      </div>
    </header>
  )
}

export default function AppHeaderPreview() {
  const [palette, setPalette] = useState<Palette>("nl")
  const [activeTab, setActiveTab] = useState<NavTab>("overview")
  return (
    <AppHeader
      palette={palette}
      activeTab={activeTab}
      health="online"
      counts={{ pods: 12, categories: 4, connections: 2 }}
      onTogglePalette={() => setPalette((p) => (p === "nl" ? "nd" : "nl"))}
      onNavigate={setActiveTab}
      onOpenNewPod={() => {}}
    />
  )
}
