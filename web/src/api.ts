export type Slot = {
  id: number
  startsAtUtc: string
  available: boolean
}

export type SlotsResponse = {
  date: string
  timeZone: string
  slots: Slot[]
}

export async function getSlots(date: string, signal: AbortSignal): Promise<SlotsResponse> {
  const response = await fetch('/api/slots?date=' + encodeURIComponent(date), { signal })

  if (!response.ok) {
    throw new Error('Slot request failed with status ' + response.status)
  }

  return response.json() as Promise<SlotsResponse>
}
