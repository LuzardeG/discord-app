import type { Server as SocketServer } from "socket.io";
import type { ClientToServerEvents, ServerToClientEvents } from "./types";

let io: SocketServer<ClientToServerEvents, ServerToClientEvents> | null = null;

export function setIOServer(
  instance: SocketServer<ClientToServerEvents, ServerToClientEvents>
) {
  io = instance;
}

export function getIO(): SocketServer<ClientToServerEvents, ServerToClientEvents> | null {
  return io;
}
