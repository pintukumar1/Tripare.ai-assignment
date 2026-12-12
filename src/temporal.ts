import { Connection } from "@temporalio/client";
import { NativeConnection } from "@temporalio/worker";

async function connectWithRetry<T>(connect: () => Promise<T>, address: string): Promise<T> {
  while (true) {
    try {
      return await connect();
    } catch (error) {
      console.error(`Temporal at ${address} is not ready yet:`, error);
      await new Promise((resolve) => setTimeout(resolve, 3000));
    }
  }
}

const address = process.env.TEMPORAL_ADDRESS ?? "localhost:7233";

export function connectToTemporalClient(): Promise<Connection> {
  return connectWithRetry(() => Connection.connect({ address }), address);
}

export function connectToTemporalWorker(): Promise<NativeConnection> {
  return connectWithRetry(() => NativeConnection.connect({ address }), address);
}
