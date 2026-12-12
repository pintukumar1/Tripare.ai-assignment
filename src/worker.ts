import { Worker } from "@temporalio/worker";
import * as activities from "./activities";
import { redis } from "./redis";
import { connectToTemporalWorker } from "./temporal";

async function startWorker(): Promise<void> {
  await redis.connect();
  const connection = await connectToTemporalWorker();
  const worker = await Worker.create({
    connection,
    workflowsPath: require.resolve("./workflows"),
    activities,
    taskQueue: process.env.TEMPORAL_TASK_QUEUE ?? "hotel-offers",
  });

  console.log("Temporal hotel offer worker is running");
  await worker.run();
}

startWorker().catch((error) => {
  console.error("Could not start Temporal worker:", error);
  process.exit(1);
});
