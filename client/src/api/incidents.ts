import { apiClient, extractApiErrorMessage } from './client'

export const SEVERITY_OPTIONS = ['Low', 'Medium', 'High', 'Critical'] as const
export const STATUS_OPTIONS = ['Open', 'Investigating', 'Resolved'] as const

export type IncidentSeverity = typeof SEVERITY_OPTIONS[number]
export type IncidentStatus = typeof STATUS_OPTIONS[number]

export interface Incident {
  _id: string
  title: string
  service: string
  severity: IncidentSeverity
  status: IncidentStatus
  createdAt?: string
  updatedAt?: string
}

export interface CreateIncidentPayload {
  title: string
  service: string
  severity: IncidentSeverity
  status: IncidentStatus
}

const INCIDENTS_PATH = '/api/incidents'

export async function getIncidents(): Promise<Incident[]> {
  const response = await apiClient.get<Incident[]>(INCIDENTS_PATH)
  if (!Array.isArray(response.data)) {
    throw new Error('Unexpected response format from incidents API.')
  }
  return response.data
}

export async function createIncident(payload: CreateIncidentPayload): Promise<Incident> {
  const response = await apiClient.post<Incident>(INCIDENTS_PATH, payload)
  return response.data
}

export async function updateIncidentStatus(
  id: string,
  status: IncidentStatus
): Promise<Incident> {
  const response = await apiClient.patch<Incident>(
    `${INCIDENTS_PATH}/${encodeURIComponent(id)}`,
    { status }
  )
  return response.data
}

export { extractApiErrorMessage }
