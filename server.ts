import { createServer } from "http";
import { parse } from "url";
import next from "next";
import { Server, Socket } from "socket.io";

const dev = process.env.NODE_ENV !== "production";
const hostname = "localhost";
const port = parseInt(process.env.PORT || "3000", 10);

const app = next({ dev, hostname, port });
const handler = app.getRequestHandler();

const CHAT_COLORS = [
  "#1DB954", "#1E90FF", "#FF4444", "#FFD700", "#9B59B6", "#FF8C00",
  "#FF1493", "#00CED1", "#32CD32", "#FF00FF", "#008080", "#FF6347",
  "#4B0082", "#98FF98", "#FF69B4", "#20B2AA", "#DDA0DD", "#F0E68C",
  "#87CEEB", "#FA8072", "#9370DB", "#3CB371", "#FFB6C1", "#4682B4",
  "#DAA520", "#CD5C5C", "#40E0D0", "#EE82EE", "#F5DEB3", "#7B68EE",
  "#48D1CC", "#C71585",
];

interface Message {
  id: string;
  username: string;
  text: string;
  color: string;
  timestamp: number;
}

interface RoomData {
  participants: Map<string, { username: string; color: string }>;
  usedColors: Set<string>;
  messages: Message[];
  lastActivity: number;
}

const rooms = new Map<string, RoomData>();

let messageCounter = 0;

const FIVE_HOURS = 5 * 60 * 60 * 1000;

function generateMessageId(): string {
  return `msg-${Date.now()}-${messageCounter++}`;
}

function cleanupInactiveRooms() {
  const now = Date.now();
  rooms.forEach((room, roomId) => {
    if (now - room.lastActivity > FIVE_HOURS) {
      rooms.delete(roomId);
      console.log(`Room ${roomId} deleted due to 5hr inactivity`);
    }
  });
}

setInterval(cleanupInactiveRooms, 60 * 60 * 1000);

function getAvailableColor(roomId: string): string {
  const room = rooms.get(roomId);
  if (!room) return CHAT_COLORS[0];

  for (const color of CHAT_COLORS) {
    if (!room.usedColors.has(color)) {
      return color;
    }
  }
  return CHAT_COLORS[0];
}

app.prepare().then(() => {
  const httpServer = createServer(async (req, res) => {
    try {
      const parsedUrl = parse(req.url!, true);
      await handler(req, res, parsedUrl);
    } catch (err) {
      console.error("Error occurred handling", req.url, err);
      res.statusCode = 500;
      res.end("internal server error");
    }
  });

  const io = new Server(httpServer, {
    cors: {
      origin: dev ? "http://localhost:3000" : "*",
      methods: ["GET", "POST"],
    },
  });

  io.on("connection", (socket: Socket) => {
    console.log("Client connected:", socket.id);

    socket.on("join-room", ({ roomId, username }: { roomId: string; username: string }) => {
      if (!rooms.has(roomId)) {
        rooms.set(roomId, {
          participants: new Map(),
          usedColors: new Set(),
          messages: [],
          lastActivity: Date.now(),
        });
      }

      const room = rooms.get(roomId)!;
      const color = getAvailableColor(roomId);

      room.participants.set(socket.id, { username, color });
      room.usedColors.add(color);
      room.lastActivity = Date.now();

      socket.join(roomId);

      socket.emit("room-joined", {
        color,
        participantCount: room.participants.size,
        messages: room.messages,
      });

      io.to(roomId).emit("participant-count", room.participants.size);

      console.log(`${username} joined room ${roomId} with color ${color}`);
    });

    socket.on("send-message", ({ roomId, text }: { roomId: string; text: string }) => {
      const room = rooms.get(roomId);
      if (!room) return;

      const participant = room.participants.get(socket.id);
      if (!participant) return;

      const message: Message = {
        id: generateMessageId(),
        username: participant.username,
        text,
        color: participant.color,
        timestamp: Date.now(),
      };

      room.messages.push(message);
      room.lastActivity = Date.now();

      io.to(roomId).emit("new-message", message);
    });

    socket.on("leave-room", ({ roomId }: { roomId: string }) => {
      const room = rooms.get(roomId);
      if (!room) return;

      const participant = room.participants.get(socket.id);
      if (participant) {
        room.usedColors.delete(participant.color);
        room.participants.delete(socket.id);
      }

      socket.leave(roomId);

      io.to(roomId).emit("participant-count", room.participants.size);

      if (room.participants.size === 0) {
        rooms.delete(roomId);
        console.log(`Room ${roomId} deleted (empty)`);
      }
    });

    socket.on("disconnect", () => {
      rooms.forEach((room, roomId) => {
        if (room.participants.has(socket.id)) {
          const participant = room.participants.get(socket.id)!;
          room.usedColors.delete(participant.color);
          room.participants.delete(socket.id);

          io.to(roomId).emit("participant-count", room.participants.size);

          if (room.participants.size === 0) {
            rooms.delete(roomId);
            console.log(`Room ${roomId} deleted (empty)`);
          }
        }
      });

      console.log("Client disconnected:", socket.id);
    });
  });

  httpServer
    .once("error", (err) => {
      console.error(err);
      process.exit(1);
    })
    .listen(port, () => {
      console.log(`> Ready on http://${hostname}:${port}`);
    });
});
