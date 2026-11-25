import { Link } from 'react-router-dom'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card'

/**
 * Minimal placeholder card for upcoming student feature steps.
 */
export default function PlaceholderPage({
  title,
  stepLabel,
  description,
  actionTo = '/',
  actionLabel = 'Go to Menu',
}) {
  return (
    <Card className="mx-auto max-w-xl">
      <CardHeader>
        <p className="text-xs font-medium text-heat">{stepLabel}</p>
        <CardTitle className="text-xl">{title}</CardTitle>
        <CardDescription className="leading-relaxed text-flame/65">
          {description}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Link
          to={actionTo}
          className="inline-flex min-h-11 items-center rounded-xl border border-flame/15 bg-brioche px-4 py-2 text-sm font-medium text-flame transition-colors duration-150 hover:bg-orange-tint"
        >
          {actionLabel}
        </Link>
      </CardContent>
    </Card>
  )
}
