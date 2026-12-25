"use client"
import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/src/shared/utils/cn"

const buttonVariants = cva(
  "inline-flex items-center cursor-pointer justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive:
          "bg-destructive text-primary-foreground hover:bg-destructive/90",
        cool: "dark:inset-shadow-2xs dark:inset-shadow-white/10 bg-linear-to-t border border-b-2 border-zinc-950/40 from-primary to-primary/85 shadow-md   ring-1 ring-inset ring-white/25 transition-[filter] duration-200 hover:brightness-110 active:brightness-90 dark:border-x-0 text-primary-foreground dark:text-primary-foreground dark:border-t-0 dark:border-primary/50 dark:ring-white/5",
        outline:
          "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
        accent: "bg-linear-to-t border border-b-2 border-orange-600/40 from-orange-500 to-orange-400 shadow-md   ring-1 ring-inset ring-white/25 transition-[filter] duration-200 hover:brightness-110 active:brightness-90 text-white",
        glass: "bg-white/70 backdrop-blur-xl border border-white/40 text-black/85 transition-all duration-700 hover:bg-white/80 hover:-translate-y-px rounded-2xl",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 rounded-md px-3 text-xs",
        lg: "h-10 rounded-md px-8",
        xl: "h-12 rounded-md px-8",
        icon: "h-9 w-9",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    const isGlass = variant === 'glass'

    if (isGlass) {
      return (
        <Comp
          className={cn(
            buttonVariants({ variant, size }),
            "relative overflow-hidden",
            className,
          )}
          style={{
            boxShadow: '0 6px 6px rgba(0,0,0,0.12), 0 0 20px rgba(0,0,0,0.06)',
            transitionTimingFunction: 'cubic-bezier(0.175, 0.885, 0.32, 2.2)',
          }}
          ref={ref}
          {...props}
        >
          {/* Glass distortion layer */}
          <div
            className="absolute inset-0 z-0 overflow-hidden rounded-[inherit]"
            style={{
              backdropFilter: 'blur(3px) saturate(1.8)',
              filter: 'url(#liquid-glass-distortion)',
              isolation: 'isolate',
            }}
          />
          {/* Frosted white overlay */}
          <div
            className="absolute inset-0 z-[1] rounded-[inherit]"
            style={{ background: 'rgba(255, 255, 255, 0.18)' }}
          />
          {/* Inset specular highlight */}
          <div
            className="absolute inset-0 z-[2] rounded-[inherit] overflow-hidden"
            style={{
              boxShadow:
                'inset 2px 2px 1px 0 rgba(255,255,255,0.5), inset -1px -1px 1px 1px rgba(255,255,255,0.5)',
            }}
          />
          {/* Content */}
          <span className="relative z-[3]">{children}</span>
        </Comp>
      )
    }

    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      >
        {children}
      </Comp>
    )
  }
)
Button.displayName = "Button"

export { LiquidGlassFilter } from "./LiquidGlassFilter"
export { Button, buttonVariants }
