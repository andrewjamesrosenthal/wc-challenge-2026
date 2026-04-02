import { Suspense } from "react";
import NewEntryForm from "./NewEntryForm";

export default function NewEntryPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="text-slate-500">Loading...</div></div>}>
      <NewEntryForm />
    </Suspense>
  );
}
