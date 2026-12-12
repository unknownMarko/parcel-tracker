import { useEffect, useState, type ReactNode } from "react"
import { Link, useNavigate, useParams } from "react-router"
import { ArrowLeftIcon, PencilIcon, Trash2Icon } from "lucide-react"
import { toast } from "sonner"

import { ErrorList } from "@/components/ErrorList"
import { StatusBadge } from "@/components/StatusBadge"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import {
  deleteShipment,
  errorMessages,
  getCourier,
  getShipment,
  type Courier,
  type Shipment,
} from "@/lib/api"

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[9rem_1fr] gap-4 py-1.5 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{children}</dd>
    </div>
  )
}

export function DetailsPage() {
  const { id = "" } = useParams()
  const navigate = useNavigate()
  const [shipment, setShipment] = useState<Shipment | null>(null)
  const [courier, setCourier] = useState<Courier | null>(null)
  const [loading, setLoading] = useState(true)
  const [errors, setErrors] = useState<string[]>([])

  useEffect(() => {
    let ignore = false

    async function loadDetails() {
      try {
        const found = await getShipment(id)
        const related = await getCourier(found.courier_id).catch(() => null)
        if (!ignore) {
          setShipment(found)
          setCourier(related)
        }
      } catch (error) {
        if (!ignore) {
          setErrors(errorMessages(error))
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    loadDetails()
    return () => {
      ignore = true
    }
  }, [id])

  async function handleDelete() {
    try {
      await deleteShipment(id)
      toast.success(`Shipment ${id} deleted`)
      navigate("/")
    } catch (error) {
      setErrors(errorMessages(error))
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <Button asChild variant="ghost" className="w-fit">
        <Link to="/">
          <ArrowLeftIcon data-icon="inline-start" />
          Back to all shipments
        </Link>
      </Button>

      <ErrorList title="Something went wrong" messages={errors} />

      {loading && <Skeleton className="h-64 w-full" />}

      {!loading && shipment && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <h1 className="font-mono text-2xl font-semibold">{shipment.tracking_number}</h1>
              <StatusBadge status={shipment.status} />
            </div>
            <div className="flex gap-2">
              <Button asChild variant="outline">
                <Link to={`/shipments/${shipment.tracking_number}/edit`}>
                  <PencilIcon data-icon="inline-start" />
                  Edit
                </Link>
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive">
                    <Trash2Icon data-icon="inline-start" />
                    Delete
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete shipment {shipment.tracking_number}?</AlertDialogTitle>
                    <AlertDialogDescription>
                      The shipment will be removed from the database. This cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction variant="destructive" onClick={handleDelete}>
                      Delete
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Shipment</CardTitle>
                <CardDescription>Collection A: shipments</CardDescription>
              </CardHeader>
              <CardContent>
                <dl>
                  <Field label="Tracking number">
                    <span className="font-mono">{shipment.tracking_number}</span>
                  </Field>
                  <Field label="Recipient">{shipment.recipient_name}</Field>
                  <Field label="Destination city">{shipment.destination_city}</Field>
                  <Field label="Weight">{shipment.weight_kg} kg</Field>
                  <Field label="Status">
                    <StatusBadge status={shipment.status} />
                  </Field>
                  <Field label="Description">{shipment.description || "–"}</Field>
                </dl>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Courier</CardTitle>
                <CardDescription>
                  Collection B: couriers, linked by courier_id {shipment.courier_id}
                </CardDescription>
              </CardHeader>
              <CardContent>
                {courier ? (
                  <dl>
                    <Field label="Courier ID">{courier.courier_id}</Field>
                    <Field label="Name">{courier.name}</Field>
                    <Field label="Phone">{courier.phone}</Field>
                    <Field label="Vehicle">
                      <span className="capitalize">{courier.vehicle}</span>
                    </Field>
                    <Field label="Region">{courier.region}</Field>
                  </dl>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Courier {shipment.courier_id} was not found.
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}
