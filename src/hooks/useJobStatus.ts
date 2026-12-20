import { useEffect, useRef, useState } from 'react'
import { api, type JobStatus } from '../services/api'

/**
 * Polls GET /api/v1/jobs/status so the UI can show what the backend's
 * background pipelines are doing (evidence sync, tripwire generation,
 * evaluation). Polls gently — job status is advisory, not latency-critical.
 *
 * onJobFinished fires once per completed job id — use it to refresh data
 * after a pipeline lands (new candidates, new tripwires, new findings).
 */
export function useJobStatus(intervalMs = 2500, onJobFinished?: (job: JobStatus) => void) {
  const [job, setJob] = useState<JobStatus | null>(null)
  const finishedRef = useRef<Set<string>>(new Set())
  const cbRef = useRef(onJobFinished)
  useEffect(() => { cbRef.current = onJobFinished })

  useEffect(() => {
    let alive = true
    const tick = async () => {
      try {
        const j = await api.getJobStatus()
        if (!alive) return
        setJob(j)
        if (j?.done && !finishedRef.current.has(j.id)) {
          finishedRef.current.add(j.id)
          cbRef.current?.(j)
        }
      } catch {
        // Backend unreachable or old version without the endpoint — stay quiet.
      }
    }
    void tick()
    const t = setInterval(tick, intervalMs)
    return () => { alive = false; clearInterval(t) }
  }, [intervalMs])

  return job
}
