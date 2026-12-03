import { useId } from 'react'
import { formatRupees } from '../lib/utils'
import { Button } from './ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from './ui/card'
import { Textarea } from './ui/textarea'

const MAX_NOTE_LENGTH = 200

/**
 * Cart checkout summary with optional 200-char kitchen note and Place Order CTA.
 */
export default function CartSummary({
  itemCount,
  total,
  note,
  onNoteChange,
  onPlaceOrder,
  submitting = false,
  hasUnavailableItems = false,
}) {
  const noteId = useId()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Order summary</CardTitle>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={noteId} className="text-sm font-medium text-flame">
              Note for canteen (optional)
            </label>
            <span className="text-xs text-flame/65 tabular-nums">
              {note.length}/{MAX_NOTE_LENGTH}
            </span>
          </div>
          <Textarea
            id={noteId}
            value={note}
            maxLength={MAX_NOTE_LENGTH}
            onChange={(e) => onNoteChange(e.target.value)}
            placeholder="Less spicy, no onions, etc."
            disabled={submitting}
          />
        </div>

        <div className="flex flex-col gap-2 border-t border-flame/10 pt-4 text-sm">
          <div className="flex items-center justify-between text-flame/65">
            <span>Items</span>
            <span className="tabular-nums">{itemCount}</span>
          </div>
          <div className="flex items-center justify-between text-base font-semibold text-flame">
            <span>Total</span>
            <span className="tabular-nums">{formatRupees(total)}</span>
          </div>
          <p className="text-xs text-flame/65">
            Final total is confirmed by the canteen database when placed.
          </p>
        </div>
      </CardContent>

      <CardFooter>
        <Button
          onClick={onPlaceOrder}
          disabled={submitting || hasUnavailableItems}
          className="w-full"
        >
          {submitting ? 'Placing order...' : 'Place order'}
        </Button>
      </CardFooter>
    </Card>
  )
}
