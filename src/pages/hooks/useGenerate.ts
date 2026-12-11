import { useCallback, useEffect, useRef, useState } from 'react'

import generate from '../../service/generate'

const useGenerate = <Data extends object>() => {
  const [data, setData] = useState<Partial<Data>>({})
  const [isGenerating, setIsGenerating] = useState(false)
  const closeRef = useRef<() => void>(() => {})

  const invoke = useCallback(
    ({ title, count, lang }: { title: string; count: number; lang: string }) => {
      closeRef.current?.()
      setIsGenerating(true)
      closeRef.current = generate({ 
        onUpdate: update => {
          if (update && typeof update === 'object') setData(update as Partial<Data>)
        },
        onClose: () => {
          setIsGenerating(false)
        },
        onError: () => {
          setIsGenerating(false)
        }
      })({ title, count, lang })
    },
    [setData],
  )

  useEffect(() => {
    return () => closeRef.current?.()
  }, [])

  return { data, invoke, isGenerating }
}

export default useGenerate
