import { useMemo } from 'react'
import { useOpsStore } from '../store/useOpsStore.js'
import { isOngoing } from './interventions.js'

// The Interventions sidebar badge: teams out right now, across every sector and activity
// (the page's own filters don't change it).
export function outNowCount(interventions) {
  return interventions.filter(isOngoing).length
}

export function useOpsBadges() {
  const { interventions } = useOpsStore()
  const interventionsBadge = useMemo(() => outNowCount(interventions), [interventions])
  return useMemo(() => ({ interventions: interventionsBadge }), [interventionsBadge])
}
