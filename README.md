# Hotel Offer Orchestrator

A small Node.js and TypeScript service that asks two mock hotel suppliers for offers, picks the cheapest offer for each hotel name with a Temporal workflow, and stores the result in Redis.

## Run with Docker Compose

You need Docker Engine and the Docker Compose plugin.

```sh
docker compose up --build -d
```

The API is at `http://localhost:3000`. The Temporal UI is at `http://localhost:8080`.

Stop the services with:

```sh
docker compose down
```

To also remove the local Redis and Temporal database data, run `docker compose down -v`.

## Try the API

Get the best offer for every hotel in Delhi:

```sh
curl "http://localhost:3000/api/hotels?city=delhi"
```

Filter offers by price. Both bounds are optional and inclusive:

```sh
curl "http://localhost:3000/api/hotels?city=delhi&minPrice=5000&maxPrice=6000"
```

Use a city without fixtures to get an empty list:

```sh
curl "http://localhost:3000/api/hotels?city=rome"
```

The supplier mock endpoints can also be called directly:

```sh
curl "http://localhost:3000/supplierA/hotels?city=delhi"
curl "http://localhost:3000/supplierB/hotels?city=delhi"
```

Check the two suppliers with:

```sh
curl "http://localhost:3000/health"
```

The API response contains the cheapest offer by exact hotel name. Each request runs a Temporal workflow. The workflow calls both supplier activities in parallel, compares their results, and saves the deduplicated offers. Redis stores offer details in a hash and prices in a sorted set; the API uses the sorted set for `minPrice` and `maxPrice` filtering.

## Run locally without Docker

Start Redis and a Temporal development server separately, then install and build the app:

```sh
npm install
npm run build
```

In one terminal, start the API:

```sh
npm run start:api
```

In another, start the worker:

```sh
npm run start:worker
```

The defaults expect Redis at `localhost:6379`, Temporal at `localhost:7233`, and the API at port `3000`. Override them with `REDIS_URL`, `TEMPORAL_ADDRESS`, `TEMPORAL_TASK_QUEUE`, `SUPPLIER_BASE_URL`, and `PORT` as needed.

## Postman

Import [`postman/Hotel Offer Orchestrator.postman_collection.json`](postman/Hotel%20Offer%20Orchestrator.postman_collection.json). It includes the Delhi overlap case, a price range, a city with no results, both supplier endpoints, and the health check.
