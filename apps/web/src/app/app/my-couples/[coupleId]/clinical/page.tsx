import { Suspense } from "react";
import { redirect } from "next/navigation";

export default function CoupleClinicalPage({
  params,
}: {
  params: Promise<{ coupleId: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <CoupleClinicalRedirect params={params} />
    </Suspense>
  );
}

async function CoupleClinicalRedirect({
  params,
}: {
  params: Promise<{ coupleId: string }>;
}) {
  const { coupleId } = await params;
  return redirect(`/app/clinical-cases/${encodeURIComponent(coupleId)}`);
}