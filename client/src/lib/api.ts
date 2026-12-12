export type ShipmentStatus = "created" | "in_transit" | "delivered" | "returned"

export type Shipment = {
  tracking_number: string
  recipient_name: string
  destination_city: string
  weight_kg: number
  status: ShipmentStatus
  courier_id: number
  description: string
}

export type Courier = {
  courier_id: number
  name: string
  phone: string
  vehicle: string
  region: string
}

export type ShipmentInput = {
  tracking_number?: string
  recipient_name: string
  destination_city: string
  weight_kg?: number
  status: ShipmentStatus
  courier_id?: number
  description: string
}

export const STATUSES: { value: ShipmentStatus; label: string }[] = [
  { value: "created", label: "Created" },
  { value: "in_transit", label: "In transit" },
  { value: "delivered", label: "Delivered" },
  { value: "returned", label: "Returned" },
]

export class ApiError extends Error {
  status: number
  messages: string[]

  constructor(status: number, messages: string[]) {
    super(messages.join(" "))
    this.status = status
    this.messages = messages
  }
}

const API_NOT_RUNNING = "The API is not running. Start it in the backend folder with: npm start"

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(url, options)
  } catch {
    throw new ApiError(0, [API_NOT_RUNNING])
  }

  const data = await response.json().catch(() => null)
  if (!response.ok) {
    if (data === null) {
      throw new ApiError(response.status, [API_NOT_RUNNING])
    }
    throw new ApiError(response.status, data.errors ?? [data.error])
  }
  return data as T
}

function sendJson(method: string, body: unknown): RequestInit {
  return {
    method: method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }
}

export function errorMessages(error: unknown): string[] {
  if (error instanceof ApiError) {
    return error.messages
  }
  return ["Something went wrong. Please try again."]
}

export function getShipments() {
  return request<Shipment[]>("/api/shipments")
}

export function searchShipments(query: string) {
  return request<Shipment[]>("/api/shipments/search?query=" + encodeURIComponent(query))
}

export function getShipment(id: string) {
  return request<Shipment>("/api/shipments/" + encodeURIComponent(id))
}

export function getCouriers() {
  return request<Courier[]>("/api/couriers")
}

export function getCourier(id: number) {
  return request<Courier>("/api/couriers/" + id)
}

export function createShipment(data: ShipmentInput) {
  return request<Shipment>("/api/shipments", sendJson("POST", data))
}

export function updateShipment(id: string, data: ShipmentInput) {
  return request<Shipment>("/api/shipments/" + encodeURIComponent(id), sendJson("PUT", data))
}

export function deleteShipment(id: string) {
  return request<{ message: string }>("/api/shipments/" + encodeURIComponent(id), { method: "DELETE" })
}
