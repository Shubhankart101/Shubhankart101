import { useEffect, useState } from 'react'

export function useLoad(load) {
  const [state, setState] = useState({ status: 'loading', data: null, error: '' })
  useEffect(() => {
    const controller = new AbortController()
    load({ signal: controller.signal })
      .then((data) => setState({ status: 'ready', data, error: '' }))
      .catch((error) => { if (error.name !== 'AbortError') setState({ status: 'error', data: null, error: error.message }) })
    return () => controller.abort()
  }, [load])
  return state
}
