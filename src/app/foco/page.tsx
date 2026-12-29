import { Suspense } from "react";
import { connection } from "next/server";
import type { Metadata } from "next";
import { FocusSkeleton } from "@/components/focus/FocusSkeleton";
import { FocusWorkspace } from "@/components/focus/FocusWorkspace";
import { listCards } from "@/features/cards/service";
import { getFocusStats, listFocusSessions } from "@/features/focus/service";
import { serializeCard, serializeFocusSession } from "@/lib/serializers";

export const metadata: Metadata = {
  title: "Foco",
};

async function FocusDataLoader() {
  await connection();

  const serverNow = new Date();
  const [cards, sessions, focusStats] = await Promise.all([
    listCards({}),
    listFocusSessions(30),
    getFocusStats(serverNow),
  ]);

  return (
    <FocusWorkspace
      initialCards={cards.map(serializeCard)}
      initialSessions={sessions.map(serializeFocusSession)}
      initialFocusStats={focusStats}
      serverNowIso={serverNow.toISOString()}
    />
  );
}

export default function FocusPage() {
  return (
    <Suspense fallback={<FocusSkeleton />}>
      <FocusDataLoader />
    </Suspense>
  );
}
