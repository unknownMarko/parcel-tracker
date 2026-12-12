const fs = require("fs");
const path = require("path");
const { MongoClient, BSON } = require("mongodb");

if (!process.env.MONGODB_URI) {
  console.error("MONGODB_URI is missing. Copy .env.example to .env and start with: npm run seed");
  process.exit(1);
}

function readCollection(name) {
  const file = path.join(__dirname, "..", "database", name + ".json");
  return BSON.EJSON.parse(fs.readFileSync(file, "utf8"));
}

async function seed() {
  const client = new MongoClient(process.env.MONGODB_URI);
  await client.connect();
  const db = client.db(process.env.DB_NAME || "courier");

  for (const name of ["couriers", "shipments"]) {
    const documents = readCollection(name);
    await db.collection(name).deleteMany({});
    await db.collection(name).insertMany(documents);
    console.log(`${name}: ${documents.length} documents`);
  }

  await db.collection("shipments").createIndex({
    description: "text",
    destination_city: "text",
    recipient_name: "text"
  });
  console.log("Text index on shipments is ready");

  await client.close();
}

seed().catch((error) => {
  console.error("Could not seed the database:", error.message);
  process.exit(1);
});
