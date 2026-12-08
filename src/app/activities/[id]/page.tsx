import { Suspense } from "react";
import ActivityDetailClient from "./ActivityDetailClient";

export default function ActivityPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-neutral-500">
          Loading activity...
        </div>
      }
    >
      <ActivityDetailClient params={params} />
    </Suspense>
  );
}