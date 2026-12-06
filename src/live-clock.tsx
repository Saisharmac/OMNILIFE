import { useEffect, useState } from 'react'

/** A one-second clock isolated from the main dashboard render tree. */
export default function LiveClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    let timer: number | undefined
    const schedule = () => {
      if (timer !== undefined) window.clearTimeout(timer)
      timer = window.setTimeout(() => { setNow(new Date()); schedule() }, 1000 - (Date.now() % 1000))
    }
    schedule()
    return () => { if (timer !== undefined) window.clearTimeout(timer) }
  }, [])
  const time = now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
  return <span className="today-pill live-clock" aria-label={`Local time ${time}, ${zone}`} title={zone}>{time}</span>
}
