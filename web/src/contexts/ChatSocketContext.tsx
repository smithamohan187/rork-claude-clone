"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { io, type Socket } from "socket.io-client";
import { useAuth } from "@/hooks/useAuth";
import { API_BASE_URL, getAccessToken, refreshAccessToken } from "@/lib/api/client";

const ChatSocketContext = createContext<Socket | null>(null);

// The one live connection to the chat server, open while somebody is signed in.
export function useChatSocket() {
  return useContext(ChatSocketContext);
}

export function ChatSocketProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const profileId = user?.profile_id ?? null;
  const [socket, setSocket] = useState<Socket | null>(null);

  // Connect after sign-in, disconnect on sign-out or when the profile changes.
  useEffect(() => {
    if (!profileId) return;
    // Goes straight to the backend (never through the /backend proxy). It signs in with the access
    // token, not the cookie, and asks for the current one on every (re)connection.
    const next = io(API_BASE_URL, {
      auth: (send) => send({ token: getAccessToken() }),
      transports: ["websocket"],
    });
    let renewed = false;

    // Lists and unread counts may have changed while we were offline.
    const refreshLists = () => queryClient.invalidateQueries({ queryKey: ["conversations"] });
    const onConnect = () => {
      renewed = false;
      refreshLists();
    };
    // An expired token is refused: get a new one and try once more.
    const onConnectError = async (err: Error) => {
      if (err.message !== "unauthorized" || renewed) return;
      renewed = true;
      const result = await refreshAccessToken();
      if (result.success) next.connect();
    };

    next.on("connect", onConnect);
    next.on("connect_error", onConnectError);
    next.on("conversation_updated", refreshLists);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hands the new connection to the pages
    setSocket(next);

    return () => {
      next.removeAllListeners();
      next.disconnect();
      setSocket(null);
    };
  }, [profileId, queryClient]);

  return <ChatSocketContext.Provider value={socket}>{children}</ChatSocketContext.Provider>;
}
