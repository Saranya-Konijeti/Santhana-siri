export function Toast({ message, tone = "success" }: { message: string; tone?: "success" | "error" }) {
  if (!message) return null;
  return (
    <div role="status" className={`fixed bottom-4 right-4 z-50 rounded-lg px-4 py-3 text-sm font-semibold shadow-lg ${tone === "success" ? "bg-[#2f8752] text-white" : "bg-red-700 text-white"}`}>
      {message}
    </div>
  );
}
