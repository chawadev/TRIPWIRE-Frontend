import { motion, type HTMLMotionProps } from 'framer-motion'
import { Loader2 } from 'lucide-react'
import type { ReactNode } from 'react'

interface ButtonProps extends Omit<HTMLMotionProps<'button'>, 'children'> {
  children?: ReactNode
  variant?: 'primary' | 'secondary' | 'ghost' | 'subtle'
  size?: 'sm' | 'md'
  loading?: boolean
  icon?: ReactNode
}

const variants = {
  primary:
    'bg-action-blue text-on-accent hover:bg-action-blue-deep shadow-[0_1px_2px_rgba(35,106,252,0.3)]',
  secondary:
    'bg-white text-ink border border-line hover:border-ink-muted/40 hover:bg-canvas',
  ghost: 'text-ink-muted hover:text-ink hover:bg-ink/[0.05]',
  subtle: 'bg-purple-soft text-brand-purple hover:bg-purple-pale',
}

const sizes = {
  sm: 'h-8 px-3 text-[13px] gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
}

export function Button({
  variant = 'secondary',
  size = 'md',
  loading,
  icon,
  className = '',
  children,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      transition={{ duration: 0.12 }}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center rounded-[10px] font-medium transition-colors duration-150
        disabled:opacity-50 disabled:pointer-events-none ${variants[variant]} ${sizes[size]} ${className}`}
      {...rest}
    >
      {loading ? <Loader2 size={15} className="animate-spin" /> : icon}
      {children}
    </motion.button>
  )
}
