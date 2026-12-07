import type { Me } from "../auth";

export type MenuEntry = "login" | "messages" | "logout";

/**
 * What the header menu offers: a visitor can sign in; a signed-in user reads Sanomat or
 * signs out. While the session is not known yet (undefined), it offers nothing.
 */
export function menuEntries(session: Me | null | undefined): MenuEntry[] {
    if (session === undefined) return [];
    return session ? ["messages", "logout"] : ["login"];
}
