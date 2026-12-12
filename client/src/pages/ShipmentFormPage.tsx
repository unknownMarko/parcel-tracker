import { useEffect, useState, type FormEvent } from "react"
import { Link, useNavigate, useParams } from "react-router"
import { ArrowLeftIcon } from "lucide-react"
import { toast } from "sonner"

import { ErrorList } from "@/components/ErrorList"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  STATUSES,
  createShipment,
  errorMessages,
  getCouriers,
  getShipment,
  updateShipment,
  type Courier,
  type ShipmentInput,
  type ShipmentStatus,
} from "@/lib/api"

type FormValues = {
  tracking_number: string
  recipient_name: string
  destination_city: string
  weight_kg: string
  status: ShipmentStatus
  courier_id: string
  description: string
}

const EMPTY_FORM: FormValues = {
  tracking_number: "",
  recipient_name: "",
  destination_city: "",
  weight_kg: "",
  status: "created",
  courier_id: "",
  description: "",
}

function numberOrUndefined(text: string) {
  return text.trim() === "" ? undefined : Number(text)
}

export function ShipmentFormPage() {
  const { id } = useParams()
  const isEdit = id !== undefined
  const navigate = useNavigate()
  const [values, setValues] = useState<FormValues>(EMPTY_FORM)
  const [couriers, setCouriers] = useState<Courier[]>([])
  const [errors, setErrors] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let ignore = false

    async function loadForm() {
      try {
        const allCouriers = await getCouriers()
        const shipment = id ? await getShipment(id) : null
        if (ignore) {
          return
        }
        setCouriers(allCouriers)
        if (shipment) {
          setValues({
            tracking_number: shipment.tracking_number,
            recipient_name: shipment.recipient_name,
            destination_city: shipment.destination_city,
            weight_kg: String(shipment.weight_kg),
            status: shipment.status,
            courier_id: String(shipment.courier_id),
            description: shipment.description,
          })
        }
      } catch (error) {
        if (!ignore) {
          setErrors(errorMessages(error))
        }
      }
    }

    loadForm()
    return () => {
      ignore = true
    }
  }, [id])

  function setField(field: keyof FormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  function readForm(): ShipmentInput {
    const data: ShipmentInput = {
      recipient_name: values.recipient_name.trim(),
      destination_city: values.destination_city.trim(),
      weight_kg: numberOrUndefined(values.weight_kg),
      status: values.status,
      courier_id: numberOrUndefined(values.courier_id),
      description: values.description.trim(),
    }
    if (!isEdit) {
      data.tracking_number = values.tracking_number.trim().toUpperCase()
    }
    return data
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setErrors([])
    try {
      const saved = isEdit ? await updateShipment(id, readForm()) : await createShipment(readForm())
      toast.success(`Shipment ${saved.tracking_number} ${isEdit ? "saved" : "created"}`)
      navigate("/")
    } catch (error) {
      setErrors(errorMessages(error))
    } finally {
      setSaving(false)
    }
  }

  const backLink = isEdit ? `/shipments/${id}` : "/"

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <Button asChild variant="ghost" className="w-fit">
        <Link to={backLink}>
          <ArrowLeftIcon data-icon="inline-start" />
          Back
        </Link>
      </Button>

      <ErrorList title="The shipment was not saved" messages={errors} />

      <Card>
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          <CardHeader>
            <CardTitle>{isEdit ? `Edit shipment ${id}` : "New shipment"}</CardTitle>
            <CardDescription>
              {isEdit
                ? "The tracking number cannot be changed."
                : "The API checks every field and explains what is wrong."}
            </CardDescription>
          </CardHeader>

          <CardContent className="grid gap-5 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="tracking_number">Tracking number</Label>
              <Input
                id="tracking_number"
                value={values.tracking_number}
                onChange={(event) => setField("tracking_number", event.target.value)}
                placeholder="e.g. PKG1009"
                disabled={isEdit}
                className="font-mono"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="status">Status</Label>
              <Select value={values.status} onValueChange={(value) => setField("status", value)}>
                <SelectTrigger id="status" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map((status) => (
                    <SelectItem key={status.value} value={status.value}>
                      {status.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="recipient_name">Recipient</Label>
              <Input
                id="recipient_name"
                value={values.recipient_name}
                onChange={(event) => setField("recipient_name", event.target.value)}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="destination_city">Destination city</Label>
              <Input
                id="destination_city"
                value={values.destination_city}
                onChange={(event) => setField("destination_city", event.target.value)}
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="weight_kg">Weight (kg)</Label>
              <Input
                id="weight_kg"
                type="number"
                step="0.1"
                value={values.weight_kg}
                onChange={(event) => setField("weight_kg", event.target.value)}
                placeholder="0.1 – 30"
              />
            </div>

            <div className="grid gap-2">
              <Label htmlFor="courier_id">Courier</Label>
              <Select value={values.courier_id} onValueChange={(value) => setField("courier_id", value)}>
                <SelectTrigger id="courier_id" className="w-full">
                  <SelectValue placeholder="Select a courier" />
                </SelectTrigger>
                <SelectContent>
                  {couriers.map((courier) => (
                    <SelectItem key={courier.courier_id} value={String(courier.courier_id)}>
                      {courier.courier_id} · {courier.name} ({courier.vehicle})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2 sm:col-span-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={values.description}
                onChange={(event) => setField("description", event.target.value)}
                placeholder="What is inside, how to handle it"
                rows={3}
              />
            </div>
          </CardContent>

          <CardFooter className="justify-end gap-2">
            <Button asChild variant="outline">
              <Link to={backLink}>Cancel</Link>
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving..." : "Save"}
            </Button>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}
