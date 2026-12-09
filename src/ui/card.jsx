import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

function Card({ className, ...props }) {
  return <article data-slot="card" className={twMerge(clsx('rounded-2xl border border-slate-200 bg-white shadow-sm', className))} {...props} />
}

function CardHeader({ className, ...props }) {
  return <div data-slot="card-header" className={twMerge('p-5', className)} {...props} />
}

function CardTitle({ className, ...props }) {
  return <h3 data-slot="card-title" className={twMerge('text-lg font-semibold text-blue-950', className)} {...props} />
}

function CardContent({ className, ...props }) {
  return <div data-slot="card-content" className={twMerge('px-5 pb-4', className)} {...props} />
}

export { Card, CardHeader, CardTitle, CardContent }

