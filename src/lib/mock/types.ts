/** Every type here describes synthetic data: no server stores any of it yet. */

export type Role = "user" | "admin";

export interface Session {
	id: string;
	name: string;
	email: string;
	role: Role;
}

export interface Post {
	id: string;
	slug: string;
	title: string;
	summary: string;
	paragraphs: string[];
	/** GTİP, pozisyon or fasıl codes (digits only) the post is about. */
	codes: string[];
	status: "published" | "draft";
	author: string;
	/** ISO date. */
	publishedAt: string;
}

export interface CodeList {
	id: string;
	name: string;
	codes: string[];
}

export interface HistoryEntry {
	id: string;
	code: string;
	group: string;
	cif: string;
	kdv: string;
	igv: string;
	/** ISO time. */
	at: string;
}

export interface MockUser {
	id: string;
	name: string;
	email: string;
	role: Role;
	status: "active" | "disabled";
	joinedAt: string;
	savedCount: number;
}

export interface EditionRow {
	year: number;
	status: "current" | "archive" | "draft";
	importedAt: string;
	nodeCount: number;
	rateCount: number;
}
