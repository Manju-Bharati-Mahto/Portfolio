export type CxRole = "owner" | "admin" | "supervisor" | "agent" | "viewer";
/** The organisation a page works on. The demo has one. */
export type CxBrand = { id: string; name: string; domain: string; timezone: string; role: CxRole };
