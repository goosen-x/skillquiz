import { type CSSProperties, useId } from "react"
import { cn } from "@/lib/utils"

const STYLES = `
@property --gooseui-tm-t {
  syntax: "<number>";
  inherits: false;
  initial-value: 0;
}

@keyframes gooseui-tm-liquid {
  from { --gooseui-tm-t: 0; }
  to { --gooseui-tm-t: 1; }
}

@keyframes gooseui-tm-blend {
  from { opacity: 0; filter: blur(0.085em); }
  to { opacity: 1; filter: blur(0); }
}

@keyframes gooseui-tm-threshold {
  from { filter: none; }
  to { filter: var(--tm-filter); }
}

@media (prefers-reduced-motion: no-preference) {
  @supports (animation-timing-function: linear(0, 1)) {
    /* Keep the native antialiasing while a phrase is at rest. */
    .gooseui-tm[data-running] .gooseui-tm-stack {
      animation: gooseui-tm-threshold var(--tm-step) linear(0, 0 var(--tm-rest), 1 var(--tm-rest), 1) infinite;
    }

    .gooseui-tm[data-running] .gooseui-tm-phrase {
      animation: gooseui-tm-blend var(--tm-cycle) linear(
        0, 1 var(--tm-enter), 1 var(--tm-leave), 0 var(--tm-exit), 0
      ) var(--tm-delay) infinite both;
    }

    @supports (opacity: pow(0.5, 0.4)) {
      .gooseui-tm[data-running][data-variant="liquid"] .gooseui-tm-phrase {
        animation-name: gooseui-tm-liquid;
        opacity: pow(var(--gooseui-tm-t), 0.4);
        filter: blur(calc(0.07em * (1 / max(0.2, var(--gooseui-tm-t)) - 1)));
      }
    }

    .gooseui-tm[data-paused] .gooseui-tm-stack,
    .gooseui-tm[data-paused] .gooseui-tm-phrase {
      animation-play-state: paused;
    }
  }
}
`

export type TextMorphProps = {
  words: readonly string[]
  variant?: "blend" | "liquid"
  /** Time a phrase stays sharp, in milliseconds. */
  interval?: number
  /** Length of the transition, in milliseconds. */
  duration?: number
  paused?: boolean
  srLabel?: string
  className?: string
}

export function TextMorph({
  words,
  variant = "blend",
  interval = 2400,
  duration = 600,
  paused = false,
  srLabel,
  className,
}: TextMorphProps) {
  const id = "tm-" + useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const phrases = words.filter((word) => word.trim())
  if (!phrases.length) return null

  const hold = Number.isFinite(interval) ? Math.max(0, interval) : 2400
  const fade = Number.isFinite(duration) ? Math.max(0, duration) : 600
  const running = phrases.length > 1 && fade > 0
  const step = hold + fade
  const cycle = step * phrases.length
  // Each layer enters, rests, then leaves as the next one enters.
  const timing = running
    ? ({
        "--tm-step": step + "ms",
        "--tm-cycle": cycle + "ms",
        "--tm-rest": (100 * hold) / step + "%",
        "--tm-enter": (100 * fade) / cycle + "%",
        "--tm-leave": 100 / phrases.length + "%",
        "--tm-exit": (100 * (step + fade)) / cycle + "%",
        "--tm-filter": "url(#" + id + ")",
      } as CSSProperties)
    : undefined

  return (
    <span
      className={cn(
        "gooseui-tm relative inline-grid min-w-0 max-w-full align-baseline",
        className,
      )}
      data-slot="text-morph"
      data-variant={variant}
      data-running={running || undefined}
      data-paused={paused || undefined}
      style={timing}
    >
      <style href="gooseui-text-morph" precedence="default">
        {STYLES}
      </style>
      <span className="sr-only">{srLabel || phrases[0]}</span>
      <span className="gooseui-tm-stack grid min-w-0" aria-hidden="true">
        {phrases.map((word, index) => (
          <span
            key={index}
            className="gooseui-tm-phrase col-start-1 row-start-1 min-w-0 wrap-anywhere opacity-0 first:opacity-100"
            style={
              { "--tm-delay": index * step - fade + "ms" } as CSSProperties
            }
          >
            {word}
          </span>
        ))}
      </span>
      {running && (
        <svg
          width="0"
          height="0"
          aria-hidden="true"
          focusable="false"
          style={{ position: "absolute" }}
        >
          <defs>
            <filter id={id} x="-15%" width="130%" y="-60%" height="220%" colorInterpolationFilters="sRGB">
              <feColorMatrix
                type="matrix"
                values={`1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${variant === "liquid" ? "32 -14.3" : "7 -2.35"}`}
              />
            </filter>
          </defs>
        </svg>
      )}
    </span>
  )
}
