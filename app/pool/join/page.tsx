import { Suspense } from "react";
import JoinPoolForm from "./JoinPoolForm";

export default function JoinPoolPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="text-slate-500">Loading...</div></div>}>
      <JoinPoolForm />
    </Suspense>
  );
}
