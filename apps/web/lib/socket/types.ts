export interface ServerToClientEvents {
  "message:new": (message: MessagePayload) => void;
  "message:updated": (message: MessagePayload) => void;
  "message:deleted": (data: { id: string; channelId: string }) => void;
  "dm:new": (message: DmPayload) => void;
  "dm:updated": (message: DmPayload) => void;
  "dm:deleted": (data: { id: string; conversationId: string }) => void;
  "reaction:update": (data: ReactionUpdate) => void;
  "typing:update": (data: { channelId: string; userId: string; username: string }) => void;
  "typing:stop": (data: { channelId: string; userId: string; username: string }) => void;
  "presence:sync": (data: { userId: string; status: string }) => void;
  "voice:update": (data: VoiceUpdate) => void;
}

export interface ClientToServerEvents {
  "channel:join": (data: { channelId: string }) => void;
  "channel:leave": (data: { channelId: string }) => void;
  "conversation:join": (data: { conversationId: string }) => void;
  "conversation:leave": (data: { conversationId: string }) => void;
  "message:send": (data: {
    channelId: string;
    content: string;
    replyToId?: string;
    attachmentIds?: string[];
  }) => void;
  "dm:send": (data: {
    conversationId: string;
    content: string;
    replyToId?: string;
  }) => void;
  "typing:start": (data: { channelId: string }) => void;
  "typing:stop": (data: { channelId: string }) => void;
  "presence:update": (data: { status: string }) => void;
  "voice:join": (data: { channelId: string }) => void;
  "voice:leave": (data: { channelId: string }) => void;
}

export interface MessagePayload {
  id: string;
  channelId: string;
  content: string;
  replyToId: string | null;
  editedAt: string | null;
  createdAt: string;
  author: {
    id: string;
    username: string;
    avatarUrl: string | null;
  };
  replyTo?: {
    id: string;
    content: string;
    author: { username: string };
  } | null;
  reactions: {
    emoji: string;
    count: number;
    users: string[];
    reacted: boolean;
  }[];
  attachments: {
    id: string;
    url: string;
    filename: string;
    mimeType: string;
  }[];
}

export interface DmPayload {
  id: string;
  conversationId: string;
  content: string;
  replyToId: string | null;
  editedAt: string | null;
  createdAt: string;
  author: {
    id: string;
    username: string;
    avatarUrl: string | null;
  };
}

export interface ReactionUpdate {
  messageId: string;
  channelId: string;
  emoji: string;
  count: number;
  users: string[];
}

export interface VoiceUpdate {
  channelId: string;
  users: { userId: string; username: string; avatarUrl: string | null }[];
}
