import { useEffect, useState, type FormEvent } from "react"
import { Link, useNavigate } from "react-router"
import { PlusIcon, SearchIcon } from "lucide-react"

import { ErrorList } from "@/components/ErrorList"
import { StatusBadge } from "@/components/StatusBadge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { errorMessages, getShipments, searchShipments, type Shipment } from "@/lib/api"

export function HomePage() {
  const navigate = useNavigate()
  const [shipments, setShipments] = useState<Shipment[]>([])
  const [searchText, setSearchText] = useState("")
  const [activeSearch, setActiveSearch] = useState("")
  const [loading, setLoading] = useState(true)
  const [errors, setErrors] = useState<string[]>([])

  useEffect(() => {
    let ignore = false

    async function loadShipments() {
      try {
        const result = activeSearch === "" ? await getShipments() : await searchShipments(activeSearch)
        if (!ignore) {
          setShipments(result)
          setErrors([])
        }
      } catch (error) {
        if (!ignore) {
          setShipments([])
          setErrors(errorMessages(error))
        }
      } finally {
        if (!ignore) {
          setLoading(false)
        }
      }
    }

    loadShipments()
    return () => {
      ignore = true
    }
  }, [activeSearch])

  function runSearch(text: string) {
    if (text !== activeSearch) {
      setLoading(true)
      setActiveSearch(text)
    }
  }

  function handleSearch(event: FormEvent) {
    event.preventDefault()
    runSearch(searchText.trim())
  }

  function showAll() {
    setSearchText("")
    runSearch("")
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Shipments</h1>
          <p className="text-sm text-muted-foreground">
            All parcels in the system. Click a tracking number to see details and the courier.
          </p>
        </div>
        <Button asChild>
          <Link to="/new">
            <PlusIcon data-icon="inline-start" />
            New shipment
          </Link>
        </Button>
      </div>

      <form onSubmit={handleSearch} className="flex flex-wrap gap-2">
        <Input
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          placeholder="Search description, city or recipient, e.g. fragile"
          className="min-w-64 flex-1"
        />
        <Button type="submit">
          <SearchIcon data-icon="inline-start" />
          Search
        </Button>
        <Button type="button" variant="outline" onClick={showAll}>
          Show all
        </Button>
      </form>

      <ErrorList title="Could not load shipments" messages={errors} />

      {!loading && errors.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {activeSearch === ""
            ? `${shipments.length} shipments`
            : `${shipments.length} results for "${activeSearch}", most relevant first`}
        </p>
      )}

      <Card className="py-0">
        <CardContent className="px-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="pl-4">Tracking no.</TableHead>
                <TableHead>Recipient</TableHead>
                <TableHead>City</TableHead>
                <TableHead className="text-right">Weight</TableHead>
                <TableHead className="pr-4">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading &&
                [1, 2, 3, 4].map((row) => (
                  <TableRow key={row}>
                    <TableCell colSpan={5} className="px-4">
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))}
              {!loading && shipments.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                    No shipments found.
                  </TableCell>
                </TableRow>
              )}
              {!loading &&
                shipments.map((shipment) => (
                  <TableRow
                    key={shipment.tracking_number}
                    className="cursor-pointer"
                    onClick={() => navigate(`/shipments/${shipment.tracking_number}`)}
                  >
                    <TableCell className="pl-4 font-mono font-medium">
                      <Link
                        to={`/shipments/${shipment.tracking_number}`}
                        className="hover:underline"
                        onClick={(event) => event.stopPropagation()}
                      >
                        {shipment.tracking_number}
                      </Link>
                    </TableCell>
                    <TableCell>{shipment.recipient_name}</TableCell>
                    <TableCell>{shipment.destination_city}</TableCell>
                    <TableCell className="text-right tabular-nums">{shipment.weight_kg} kg</TableCell>
                    <TableCell className="pr-4">
                      <StatusBadge status={shipment.status} />
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
