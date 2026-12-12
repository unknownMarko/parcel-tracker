import { Link, Route, Routes } from "react-router"
import { PackageIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Toaster } from "@/components/ui/sonner"
import { DetailsPage } from "@/pages/DetailsPage"
import { HomePage } from "@/pages/HomePage"
import { ShipmentFormPage } from "@/pages/ShipmentFormPage"

function NotFoundPage() {
  return (
    <div className="flex flex-col items-start gap-4">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <Button asChild variant="outline">
        <Link to="/">Back to all shipments</Link>
      </Button>
    </div>
  )
}

export default function App() {
  return (
    <div className="min-h-svh bg-muted/40">
      <header className="border-b bg-background">
        <div className="mx-auto flex max-w-5xl items-center gap-3 px-6 py-4">
          <Link to="/" className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <PackageIcon className="size-5" />
            </span>
            <span>
              <span className="block font-semibold leading-tight">Parcel Tracker</span>
              <span className="block text-xs text-muted-foreground">Courier shipment manager</span>
            </span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 py-8">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/new" element={<ShipmentFormPage />} />
          <Route path="/shipments/:id" element={<DetailsPage />} />
          <Route path="/shipments/:id/edit" element={<ShipmentFormPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>

      <Toaster position="top-center" richColors />
    </div>
  )
}
