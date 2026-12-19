import { useId, useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { Button } from '../ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card'
import { Input } from '../ui/input'
import { Textarea } from '../ui/textarea'

const CATEGORY_SUGGESTIONS = ['Breakfast', 'Lunch', 'Snacks', 'Beverages', 'General']

/**
 * Inline dish creation and editing form for canteen staff.
 */
export default function DishForm({
  initialDish = null,
  submitting = false,
  error = '',
  onSubmit,
  onCancel,
}) {
  const isEditing = Boolean(initialDish)
  const nameId = useId()
  const categoryId = useId()
  const categoryListId = useId()
  const priceId = useId()
  const imageId = useId()
  const descId = useId()

  const [name, setName] = useState(initialDish?.name ?? '')
  const [category, setCategory] = useState(initialDish?.category ?? 'Snacks')
  const [price, setPrice] = useState(
    initialDish?.price !== undefined ? String(initialDish.price) : '',
  )
  const [imageUrl, setImageUrl] = useState(initialDish?.image_url ?? '')
  const [description, setDescription] = useState(initialDish?.description ?? '')
  const [isVeg, setIsVeg] = useState(initialDish ? initialDish.is_veg !== false : true)
  const [isAvailable, setIsAvailable] = useState(
    initialDish ? initialDish.is_available !== false : true,
  )
  const [localError, setLocalError] = useState('')

  const visibleError = localError || error

  function handleSubmit(event) {
    event.preventDefault()
    if (submitting) return

    const trimmedName = name.trim()
    const trimmedCategory = category.trim() || 'General'
    const numericPrice = Number(price)

    if (!trimmedName) {
      setLocalError('Enter a dish name.')
      return
    }
    if (price === '' || !Number.isFinite(numericPrice) || numericPrice < 0) {
      setLocalError('Enter a valid price (0 or greater).')
      return
    }

    setLocalError('')
    onSubmit({
      name: trimmedName,
      category: trimmedCategory,
      price: numericPrice,
      image_url: imageUrl.trim() || null,
      description: description.trim(),
      is_veg: isVeg,
      is_available: isAvailable,
    })
  }

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="text-lg">
          {isEditing ? `Edit ${initialDish.name}` : 'Add new dish'}
        </CardTitle>
      </CardHeader>

      <CardContent>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {visibleError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-heat/25 bg-heat-tint px-3.5 py-3 text-sm text-flame"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0 text-heat" aria-hidden="true" />
              <span>{visibleError}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={nameId} className="text-sm font-medium text-flame">
                Dish name
              </label>
              <Input
                id={nameId}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Masala Dosa"
                maxLength={80}
                disabled={submitting}
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={categoryId} className="text-sm font-medium text-flame">
                Category
              </label>
              <Input
                id={categoryId}
                list={categoryListId}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Breakfast"
                maxLength={40}
                disabled={submitting}
              />
              <datalist id={categoryListId}>
                {CATEGORY_SUGGESTIONS.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={priceId} className="text-sm font-medium text-flame">
                Price (₹)
              </label>
              <Input
                id={priceId}
                type="number"
                min="0"
                step="0.5"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                placeholder="45"
                disabled={submitting}
                required
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor={imageId} className="text-sm font-medium text-flame">
                Image path or URL (optional)
              </label>
              <Input
                id={imageId}
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="/images/menu/masala-dosa.jpg"
                disabled={submitting}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={descId} className="text-sm font-medium text-flame">
              Description
            </label>
            <Textarea
              id={descId}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short description for students..."
              maxLength={300}
              disabled={submitting}
            />
          </div>

          <div className="flex flex-wrap items-center gap-5 pt-1">
            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-medium text-flame">
              <input
                type="checkbox"
                checked={isVeg}
                onChange={(e) => setIsVeg(e.target.checked)}
                disabled={submitting}
                className="size-4 accent-heat"
              />
              <span>Vegetarian</span>
            </label>

            <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 text-sm font-medium text-flame">
              <input
                type="checkbox"
                checked={isAvailable}
                onChange={(e) => setIsAvailable(e.target.checked)}
                disabled={submitting}
                className="size-4 accent-heat"
              />
              <span>Available now</span>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-flame/10 pt-4">
            <Button variant="outline" onClick={onCancel} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting
                ? isEditing
                  ? 'Saving...'
                  : 'Adding...'
                : isEditing
                  ? 'Save changes'
                  : 'Add dish'}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
