"use client";

import { cn, getInitials } from "@/lib/utils";

interface AvatarProps {
  src?: string | null;
  name: string;
  size?: "sm" | "md" | "lg";
  status?: string;
  className?: string;
}

const sizes = { sm: "w-8 h-8 text-xs", md: "w-10 h-10 text-sm", lg: "w-20 h-20 text-2xl" };
const statusColors = {
  ONLINE: "bg-discord-online",
  IDLE: "bg-discord-idle",
  DND: "bg-discord-dnd",
  OFFLINE: "bg-discord-muted",
};

export function Avatar({ src, name, size = "md", status, className }: AvatarProps) {
  return (
    <div className={cn("relative flex-shrink-0", className)}>
      <div
        className={cn(
          "rounded-full overflow-hidden bg-discord-accent flex items-center justify-center font-semibold text-white",
          sizes[size]
        )}
      >
        {src ? (
          <img src={src} alt={name} className="w-full h-full object-cover" />
        ) : (
          getInitials(name)
        )}
      </div>
      {status && (
        <div
          className={cn(
            "absolute bottom-0 right-0 rounded-full border-[3px] border-discord-sidebar",
            statusColors[status as keyof typeof statusColors] || statusColors.OFFLINE,
            size === "sm" ? "w-3 h-3" : "w-3.5 h-3.5"
          )}
        />
      )}
    </div>
  );
}
