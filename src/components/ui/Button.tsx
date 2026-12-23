import { forwardRef, type ReactNode } from 'react'
import { Link, type LinkProps } from 'react-router-dom'
import { motion, type HTMLMotionProps } from 'framer-motion'
import { playSound } from '@/lib/audio'

type Variant = 'gold' | 'ghost' | 'danger'

const base =
  'relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-sm px-7 py-3.5 font-display text-[13px] font-semibold uppercase tracking-[0.22em] transition-colors disabled:cursor-not-allowed disabled:opacity-50'

const variants: Record<Variant, string> = {
  gold: 'bg-gradient-to-b from-gold-light via-gold to-gold-dark text-ink shadow-[0_0_0_1px_rgba(255,242,207,0.4)_inset,0_10px_30px_-8px_rgba(212,162,76,0.55)] hover:from-[#fff2cf] hover:to-gold',
  ghost: 'border border-gold/40 text-gold-light hover:border-gold hover:bg-gold/10',
  danger: 'border border-wax/70 text-[#e9a3a0] hover:bg-wax/20',
}

function Shine() {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute inset-y-0 -left-full w-1/2 -skew-x-12 bg-gradient-to-r from-transparent via-white/40 to-transparent transition-all duration-700 group-hover:left-[120%]"
    />
  )
}

interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children' | 'ref'> {
  variant?: Variant
  children: ReactNode
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'gold', className = '', children, onClick, ...rest },
  ref,
) {
  return (
    <motion.button
      ref={ref}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.97 }}
      className={`group ${base} ${variants[variant]} ${className}`}
      onMouseEnter={() => playSound('tick')}
      onClick={(e) => {
        playSound('page')
        onClick?.(e)
      }}
      {...rest}
    >
      {variant === 'gold' && <Shine />}
      <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
    </motion.button>
  )
})

interface ButtonLinkProps extends LinkProps {
  variant?: Variant
  children: ReactNode
}

export function ButtonLink({ variant = 'gold', className = '', children, ...rest }: ButtonLinkProps) {
  return (
    <motion.span whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }} className="inline-block">
      <Link
        className={`group ${base} ${variants[variant]} ${className}`}
        onMouseEnter={() => playSound('tick')}
        onClick={() => playSound('page')}
        {...rest}
      >
        {variant === 'gold' && <Shine />}
        <span className="relative z-10 inline-flex items-center gap-2">{children}</span>
      </Link>
    </motion.span>
  )
}
