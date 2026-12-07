"use client";
import { useEffect } from "react";
import { SessionProvider, useSession } from "next-auth/react";
import { SWRConfig } from "swr";
import { fetcher } from "@/lib/fetcher";
import { useLibrary } from "@/store/library";

function LibrarySync() {
  const { status, data } = useSession();
  const userId = data?.user?.id;
  useEffect(() => {
    if (status === "authenticated") useLibrary.getState().load();
    else if (status === "unauthenticated") useLibrary.getState().reset();
  }, [status, userId]);
  return null;
}

export default function Providers({ children, session }) {
  return (
    <SessionProvider session={session} refetchOnWindowFocus={false}>
      <SWRConfig value={{ fetcher, revalidateOnFocus: false, dedupingInterval: 10_000, errorRetryCount: 2 }}>
        <LibrarySync />
        {children}
      </SWRConfig>
    </SessionProvider>
  );
}
