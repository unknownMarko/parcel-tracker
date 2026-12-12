const express = require("express");
const { MongoClient } = require("mongodb");

if (!process.env.MONGODB_URI) {
  console.error("MONGODB_URI is missing. Copy .env.example to .env and start with: npm start");
  process.exit(1);
}

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;
const client = new MongoClient(process.env.MONGODB_URI);
let db;

const STATUSES = ["created", "in_transit", "delivered", "returned"];
const TRACKING_NUMBER = /^PKG\d{4}$/;

function isText(value) {
  return typeof value === "string" && value.trim() !== "";
}

function isTrackingNumber(value) {
  return typeof value === "string" && TRACKING_NUMBER.test(value);
}

function validateShipment(body, isNew) {
  const errors = [];
  const sent = (field) => body[field] !== undefined;

  if (isNew && !isTrackingNumber(body.tracking_number)) {
    errors.push("tracking_number is required and must look like PKG1234");
  }
  if ((isNew || sent("recipient_name")) && !isText(body.recipient_name)) {
    errors.push("recipient_name is required and must be text");
  }
  if ((isNew || sent("destination_city")) && !isText(body.destination_city)) {
    errors.push("destination_city is required and must be text");
  }
  if ((isNew || sent("weight_kg")) &&
      (!Number.isFinite(body.weight_kg) || body.weight_kg < 0.1 || body.weight_kg > 30)) {
    errors.push("weight_kg must be a number from 0.1 to 30");
  }
  if (sent("status") && !STATUSES.includes(body.status)) {
    errors.push("status must be one of: " + STATUSES.join(", "));
  }
  if ((isNew || sent("courier_id")) && !Number.isInteger(body.courier_id)) {
    errors.push("courier_id is required and must be a whole number");
  }
  if (sent("description") && typeof body.description !== "string") {
    errors.push("description must be text");
  }
  return errors;
}

async function courierExists(courierId) {
  const courier = await db.collection("couriers").findOne({ courier_id: courierId });
  return courier !== null;
}

app.get("/api", (req, res) => {
  res.send("Parcel Tracker API is running!");
});

app.get("/api/shipments", async (req, res) => {
  try {
    const shipments = await db.collection("shipments").find().sort({ tracking_number: 1 }).toArray();
    res.status(200).json(shipments);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not read shipments from the database" });
  }
});

app.get("/api/shipments/search", async (req, res) => {
  try {
    const query = req.query.query;
    if (typeof query !== "string" || query.trim() === "") {
      return res.status(400).json({ error: "Give a search term, for example /api/shipments/search?query=fragile" });
    }
    const shipments = await db.collection("shipments")
      .find({ $text: { $search: query } }, { projection: { score: { $meta: "textScore" } } })
      .sort({ score: { $meta: "textScore" } })
      .toArray();
    res.status(200).json(shipments);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not search the shipments" });
  }
});

app.get("/api/shipments/:id", async (req, res) => {
  try {
    const id = req.params.id;
    if (!isTrackingNumber(id)) {
      return res.status(400).json({ error: "Tracking number must look like PKG1234" });
    }
    const shipment = await db.collection("shipments").findOne({ tracking_number: id });
    if (!shipment) {
      return res.status(404).json({ error: `Shipment ${id} not found` });
    }
    res.status(200).json(shipment);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not read the shipment from the database" });
  }
});

app.get("/api/couriers", async (req, res) => {
  try {
    const couriers = await db.collection("couriers").find().sort({ courier_id: 1 }).toArray();
    res.status(200).json(couriers);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not read couriers from the database" });
  }
});

app.get("/api/couriers/:id", async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id)) {
      return res.status(400).json({ error: "Courier ID must be a whole number, for example 101" });
    }
    const courier = await db.collection("couriers").findOne({ courier_id: id });
    if (!courier) {
      return res.status(404).json({ error: `Courier ${id} not found` });
    }
    res.status(200).json(courier);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not read the courier from the database" });
  }
});

app.post("/api/shipments", async (req, res) => {
  try {
    const body = req.body || {};
    const errors = validateShipment(body, true);
    if (errors.length > 0) {
      return res.status(400).json({ errors: errors });
    }
    if (!(await courierExists(body.courier_id))) {
      return res.status(400).json({ errors: [`Courier ${body.courier_id} does not exist`] });
    }
    const existing = await db.collection("shipments").findOne({ tracking_number: body.tracking_number });
    if (existing) {
      return res.status(409).json({ error: `Shipment ${body.tracking_number} already exists` });
    }
    const newShipment = {
      tracking_number: body.tracking_number,
      recipient_name: body.recipient_name.trim(),
      destination_city: body.destination_city.trim(),
      weight_kg: body.weight_kg,
      status: body.status || "created",
      courier_id: body.courier_id,
      description: (body.description || "").trim()
    };
    await db.collection("shipments").insertOne(newShipment);
    res.status(201).json(newShipment);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not add the shipment" });
  }
});

app.put("/api/shipments/:id", async (req, res) => {
  try {
    const id = req.params.id;
    if (!isTrackingNumber(id)) {
      return res.status(400).json({ errors: ["Tracking number must look like PKG1234"] });
    }
    const body = req.body || {};
    const errors = validateShipment(body, false);
    if (errors.length > 0) {
      return res.status(400).json({ errors: errors });
    }
    const allowed = ["recipient_name", "destination_city", "weight_kg", "status", "courier_id", "description"];
    const changes = {};
    for (const field of allowed) {
      if (body[field] !== undefined) {
        changes[field] = typeof body[field] === "string" ? body[field].trim() : body[field];
      }
    }
    if (Object.keys(changes).length === 0) {
      return res.status(400).json({ errors: ["Send at least one field to change"] });
    }
    if (changes.courier_id !== undefined && !(await courierExists(changes.courier_id))) {
      return res.status(400).json({ errors: [`Courier ${changes.courier_id} does not exist`] });
    }
    const result = await db.collection("shipments").updateOne({ tracking_number: id }, { $set: changes });
    if (result.matchedCount === 0) {
      return res.status(404).json({ error: `Shipment ${id} not found` });
    }
    const shipment = await db.collection("shipments").findOne({ tracking_number: id });
    res.status(200).json(shipment);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not change the shipment" });
  }
});

app.delete("/api/shipments/:id", async (req, res) => {
  try {
    const id = req.params.id;
    if (!isTrackingNumber(id)) {
      return res.status(400).json({ error: "Tracking number must look like PKG1234" });
    }
    const result = await db.collection("shipments").deleteOne({ tracking_number: id });
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: `Shipment ${id} not found` });
    }
    res.status(200).json({ message: `Shipment ${id} deleted` });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Could not delete the shipment" });
  }
});

app.use("/api", (req, res) => {
  res.status(404).json({ error: `Endpoint ${req.method} ${req.originalUrl} does not exist` });
});

app.use((error, req, res, next) => {
  if (error.type === "entity.parse.failed") {
    return res.status(400).json({ errors: ["The request body is not valid JSON"] });
  }
  console.error(error);
  res.status(500).json({ error: "Unexpected server error" });
});

async function start() {
  await client.connect();
  db = client.db(process.env.DB_NAME || "courier");
  console.log("Connected to MongoDB Atlas");
  app.listen(PORT, (error) => {
    if (error) {
      console.error("Could not start the API:", error.message);
      process.exit(1);
    }
    console.log(`API running at http://localhost:${PORT}`);
  });
}

start().catch((error) => {
  console.error("Could not connect to MongoDB:", error.message);
  process.exit(1);
});
