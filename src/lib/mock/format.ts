/** "2026-03-04" as "4 Mart 2026". */
export function formatDate(iso: string): string {
	return new Date(iso).toLocaleDateString("tr-TR", {
		day: "numeric",
		month: "long",
		year: "numeric",
		timeZone: "UTC",
	});
}

export function formatDateTime(iso: string): string {
	return new Date(iso).toLocaleString("tr-TR", {
		day: "numeric",
		month: "short",
		year: "numeric",
		hour: "2-digit",
		minute: "2-digit",
	});
}
