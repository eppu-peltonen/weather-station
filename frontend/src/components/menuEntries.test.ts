import { describe, expect, it } from "vitest";
import { menuEntries } from "./menuEntries";

describe("the header menu", () => {
    it("offers a visitor the login and no Sanomat", () => {
        expect(menuEntries(null)).toEqual(["login"]);
    });

    it("offers a signed-in user Sanomat and logout", () => {
        expect(menuEntries({ username: "tester" })).toEqual([
            "messages",
            "logout",
        ]);
    });

    it("offers nothing while the session is not known", () => {
        expect(menuEntries(undefined)).toEqual([]);
    });
});
