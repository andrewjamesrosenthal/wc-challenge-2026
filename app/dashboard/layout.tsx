import { Navbar } from "@/components/layout/Navbar";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#f8fafb]">
      <Navbar />
      <main className="flex-1">{children}</main>
    </div>
  );
}
