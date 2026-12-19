import { useEffect, useRef, useState } from 'react'

/**
 * Subscribes to `/api/orders/stream` (SSE) and invokes `onOrderUpdated` when
 * an order changes. Falls back silently when `EventSource` is unavailable.
 */
export function useOrderStream({ enabled, onOrderUpdated }) {
  const [streamStatus, setStreamStatus] = useState('connecting')
  const callbackRef = useRef(onOrderUpdated)

  useEffect(() => {
    callbackRef.current = onOrderUpdated
  }, [onOrderUpdated])

  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || typeof window.EventSource !== 'function') {
      return undefined
    }

    const source = new window.EventSource('/api/orders/stream')

    const handleOpen = () => setStreamStatus('live')
    const handleError = () => setStreamStatus('reconnecting')
    const handleOrderUpdated = () => {
      setStreamStatus('live')
      callbackRef.current?.()
    }

    source.addEventListener('open', handleOpen)
    source.addEventListener('error', handleError)
    source.addEventListener('order-updated', handleOrderUpdated)

    return () => {
      source.removeEventListener('open', handleOpen)
      source.removeEventListener('error', handleError)
      source.removeEventListener('order-updated', handleOrderUpdated)
      source.close()
    }
  }, [enabled])

  return enabled ? streamStatus : 'offline'
}
