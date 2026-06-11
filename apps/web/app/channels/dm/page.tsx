"use client";

import { ChannelSidebar } from "@/components/layout/ChannelSidebar";
import { FriendsPanel } from "@/components/layout/FriendsPanel";

export default function DmHomePage() {
  return (
    <>
      <ChannelSidebar isDm />
      <FriendsPanel />
    </>
  );
}
