export function formatMessageTime(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();

  // Reset jam untuk perbandingan hari
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const msgDay = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  const diffDays = Math.floor(
    (today.getTime() - msgDay.getTime()) / (1000 * 60 * 60 * 24),
  );

  if (diffDays === 0) {
    // Hari ini — tampilkan HH:mm
    return date.toLocaleTimeString("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  if (diffDays <= 6) {
    // <= 6 hari — tampilkan nama hari
    return date.toLocaleDateString("en-US", { weekday: "long" });
  }

  // > 6 hari — tampilkan DD/MM/YYYY
  const d = String(date.getDate()).padStart(2, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const y = date.getFullYear();
  return `${d}/${m}/${y}`;
}
