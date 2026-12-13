# API tests with curl

Manual tests for the Parcel Tracker API. Every endpoint is tested with a normal request, a non-existing ID and invalid input, where it applies.

## Before you start

1. Start the backend: `cd backend` and `npm start`. Wait for `API running at http://localhost:3000`.
2. Open a second terminal and copy the commands one by one. Use **PowerShell 7** or **Git Bash**. On Windows, type `pwsh` first: the old Windows PowerShell 5.1 does not run these commands correctly (see the end of this file).
3. `-i` prints the status line first, e.g. `HTTP/1.1 200 OK`, then the headers and the JSON body.
4. Run the tests in this order. Test 17 creates the test shipment `PKG9000`, tests 18 to 24 change and delete it, so the sample data `PKG1001` to `PKG1008` stays untouched.

## Overview

| # | Request | Expected |
|---|---|---|
| 1 | GET all shipments | 200 |
| 2 | GET shipment PKG1001 | 200 |
| 3 | GET shipment PKG0000 (does not exist) | 404 |
| 4 | GET shipment abc (invalid ID) | 400 |
| 5 | GET courier 101 | 200 |
| 6 | GET courier 999 (does not exist) | 404 |
| 7 | GET courier abc (invalid ID) | 400 |
| 8 | Search "fragile" | 200 |
| 9 | Search "zilina" (no diacritics) | 200 |
| 10 | Search "xyzabc" (no match) | 200 |
| 11 | Search without a search term | 400 |
| 12 | GET all couriers | 200 |
| 13 | POST empty body | 400 |
| 14 | POST with courier 999 | 400 |
| 15 | POST invalid JSON | 400 |
| 16 | POST with weight 50 kg | 400 |
| 17 | POST new shipment PKG9000 | 201 |
| 18 | POST PKG9000 again (duplicate) | 409 |
| 19 | PUT PKG9000 status delivered | 200 |
| 20 | PUT PKG0000 (does not exist) | 404 |
| 21 | PUT unknown status | 400 |
| 22 | PUT nothing to change | 400 |
| 23 | DELETE PKG9000 | 200 |
| 24 | DELETE PKG9000 again | 404 |
| 25 | Unknown endpoint | 404 |

## 1. GET all shipments

### Test 1: all shipments
```bash
curl -i "http://localhost:3000/api/shipments"
```
Expected: `200 OK`, a JSON array of all shipments sorted by tracking number.

## 2. GET one shipment

### Test 2: existing shipment
```bash
curl -i "http://localhost:3000/api/shipments/PKG1001"
```
Expected: `200 OK`, the shipment PKG1001 (Jana Nováková, Bratislava).

### Test 3: shipment does not exist
```bash
curl -i "http://localhost:3000/api/shipments/PKG0000"
```
Expected: `404 Not Found`, `{"error":"Shipment PKG0000 not found"}`.

### Test 4: invalid tracking number
```bash
curl -i "http://localhost:3000/api/shipments/abc"
```
Expected: `400 Bad Request`, `{"error":"Tracking number must look like PKG1234"}`.

## 3. GET one courier (collection B)

### Test 5: existing courier
```bash
curl -i "http://localhost:3000/api/couriers/101"
```
Expected: `200 OK`, the courier 101 (Peter Kováč).

### Test 6: courier does not exist
```bash
curl -i "http://localhost:3000/api/couriers/999"
```
Expected: `404 Not Found`, `{"error":"Courier 999 not found"}`.

### Test 7: courier ID is not a number
```bash
curl -i "http://localhost:3000/api/couriers/abc"
```
Expected: `400 Bad Request`, `{"error":"Courier ID must be a whole number, for example 101"}`.

## 4. Search with the text index

### Test 8: search for "fragile"
```bash
curl -i "http://localhost:3000/api/shipments/search?query=fragile"
```
Expected: `200 OK`, PKG1006 and PKG1001, the best match first. Every result has a `score` field with its relevance.

### Test 9: search without diacritics
```bash
curl -i "http://localhost:3000/api/shipments/search?query=zilina"
```
Expected: `200 OK`, PKG1004 going to Žilina. The text index ignores diacritics and upper and lower case.

### Test 10: nothing found
```bash
curl -i "http://localhost:3000/api/shipments/search?query=xyzabc"
```
Expected: `200 OK`, an empty array `[]`. No match is not an error.

### Test 11: missing search term
```bash
curl -i "http://localhost:3000/api/shipments/search"
```
Expected: `400 Bad Request`, `{"error":"Give a search term, for example /api/shipments/search?query=fragile"}`.

## 5. GET all couriers

### Test 12: all couriers
```bash
curl -i "http://localhost:3000/api/couriers"
```
Expected: `200 OK`, a JSON array of the 5 couriers (101 to 105).

## 6. POST a new shipment

### Test 13: empty body
```bash
curl -i -X POST "http://localhost:3000/api/shipments" -H "Content-Type: application/json" -d '{}'
```
Expected: `400 Bad Request`, a list of 5 errors: tracking_number, recipient_name, destination_city, weight_kg and courier_id are missing.

### Test 14: courier does not exist
```bash
curl -i -X POST "http://localhost:3000/api/shipments" -H "Content-Type: application/json" -d '{"tracking_number":"PKG9000","recipient_name":"Test Recipient","destination_city":"Nitra","weight_kg":1.5,"courier_id":999}'
```
Expected: `400 Bad Request`, `{"errors":["Courier 999 does not exist"]}`.

### Test 15: body is not valid JSON
```bash
curl -i -X POST "http://localhost:3000/api/shipments" -H "Content-Type: application/json" -d '{"tracking_number":"PKG9000",'
```
Expected: `400 Bad Request`, `{"errors":["The request body is not valid JSON"]}`.

### Test 16: weight out of range
```bash
curl -i -X POST "http://localhost:3000/api/shipments" -H "Content-Type: application/json" -d '{"tracking_number":"PKG9000","recipient_name":"Test Recipient","destination_city":"Nitra","weight_kg":50,"courier_id":102}'
```
Expected: `400 Bad Request`, `{"errors":["weight_kg must be a number from 0.1 to 30"]}`.

### Test 17: new shipment
```bash
curl -i -X POST "http://localhost:3000/api/shipments" -H "Content-Type: application/json" -d '{"tracking_number":"PKG9000","recipient_name":"Test Recipient","destination_city":"Nitra","weight_kg":1.5,"courier_id":102,"description":"Test shipment, books"}'
```
Expected: `201 Created`, the new shipment with `"status":"created"` (the default).

### Test 18: duplicate tracking number
```bash
curl -i -X POST "http://localhost:3000/api/shipments" -H "Content-Type: application/json" -d '{"tracking_number":"PKG9000","recipient_name":"Test Recipient","destination_city":"Nitra","weight_kg":1.5,"courier_id":102}'
```
Expected: `409 Conflict`, `{"error":"Shipment PKG9000 already exists"}`.

## 7. PUT: edit a shipment

### Test 19: mark as delivered
```bash
curl -i -X PUT "http://localhost:3000/api/shipments/PKG9000" -H "Content-Type: application/json" -d '{"status":"delivered"}'
```
Expected: `200 OK`, the changed shipment with `"status":"delivered"`.

### Test 20: shipment does not exist
```bash
curl -i -X PUT "http://localhost:3000/api/shipments/PKG0000" -H "Content-Type: application/json" -d '{"status":"delivered"}'
```
Expected: `404 Not Found`, `{"error":"Shipment PKG0000 not found"}`.

### Test 21: unknown status
```bash
curl -i -X PUT "http://localhost:3000/api/shipments/PKG9000" -H "Content-Type: application/json" -d '{"status":"lost"}'
```
Expected: `400 Bad Request`, `{"errors":["status must be one of: created, in_transit, delivered, returned"]}`.

### Test 22: nothing to change
```bash
curl -i -X PUT "http://localhost:3000/api/shipments/PKG9000" -H "Content-Type: application/json" -d '{}'
```
Expected: `400 Bad Request`, `{"errors":["Send at least one field to change"]}`.

## 8. DELETE a shipment

### Test 23: delete the test shipment
```bash
curl -i -X DELETE "http://localhost:3000/api/shipments/PKG9000"
```
Expected: `200 OK`, `{"message":"Shipment PKG9000 deleted"}`.

### Test 24: delete it again
```bash
curl -i -X DELETE "http://localhost:3000/api/shipments/PKG9000"
```
Expected: `404 Not Found`, `{"error":"Shipment PKG9000 not found"}`.

## 9. Unknown endpoint

### Test 25: endpoint does not exist
```bash
curl -i "http://localhost:3000/api/parcels"
```
Expected: `404 Not Found`, `{"error":"Endpoint GET /api/parcels does not exist"}`.

## If something goes wrong

- `curl: (7) Failed to connect`: the backend is not running. Start it with `npm start` in `backend/`.
- Test 17 returns `409`: PKG9000 is left from an earlier run. Run test 23, then start again from test 13.
- `curl` asks for `Uri:` or prints an Invoke-WebRequest error: you are in the old Windows PowerShell 5.1, where `curl` is a different command. Press Ctrl+C, type `pwsh` to switch to PowerShell 7 and run the command again. `$PSVersionTable.PSVersion` shows the version: it must start with 7.
- `{"errors":["The request body is not valid JSON"]}` in tests other than 15: also Windows PowerShell 5.1, which removes the quotes from the JSON body. Switch to PowerShell 7 with `pwsh`.
