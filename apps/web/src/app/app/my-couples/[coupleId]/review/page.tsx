import { Suspense } from "react";
import { redirect } from "next/navigation";

export default function CoupleReviewPage({
  params,
}: {
  params: Promise<{ coupleId: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <CoupleReviewRedirect params={params} />
    </Suspense>
  );
}

async function CoupleReviewRedirect({
  params,
}: {
  params: Promise<{ coupleId: string }>;
}) {
  const { coupleId } = await params;
  return redirect(`/app/clinical-cases/${encodeURIComponent(coupleId)}`);
}