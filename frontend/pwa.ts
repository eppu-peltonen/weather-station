import { readFileSync } from "node:fs";
import type { Plugin } from "vite";

type Surface = { light: string; dark: string };

// The page colour in both themes, read from the token the app paints with.
export const surfaceColours = (tokensCss: string): Surface => {
    const match = tokensCss.match(
        /--surface:\s*light-dark\((#\w{6}),\s*(#\w{6})\)/,
    );
    if (!match) {
        throw Error(
            "--surface is not a light-dark() colour in src/tokens.css: restore it so the manifest and theme colour can read it",
        );
    }
    return { light: match[1], dark: match[2] };
};

export const manifest = (surface: Surface) => ({
    name: "Sääasema",
    short_name: "Sääasema",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: surface.light,
    theme_color: surface.light,
    icons: [
        { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
        { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
        {
            src: "/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "maskable",
        },
    ],
});

const themeColourTags = (surface: Surface) => [
    {
        tag: "meta",
        attrs: {
            name: "theme-color",
            content: surface.light,
            media: "(prefers-color-scheme: light)",
        },
        injectTo: "head" as const,
    },
    {
        tag: "meta",
        attrs: {
            name: "theme-color",
            content: surface.dark,
            media: "(prefers-color-scheme: dark)",
        },
        injectTo: "head" as const,
    },
];

const MANIFEST_PATH = "/manifest.webmanifest";

// Serves the web app manifest and puts the theme colours in the page, both
// taken from tokens.css so the colours are written down once.
export const installable = (tokensPath: string): Plugin => {
    const surface = () => surfaceColours(readFileSync(tokensPath, "utf8"));
    const body = () => JSON.stringify(manifest(surface()), null, 2);
    return {
        name: "installable",
        configureServer(server) {
            server.middlewares.use(MANIFEST_PATH, (_req, res) => {
                res.setHeader("Content-Type", "application/manifest+json");
                res.end(body());
            });
        },
        generateBundle() {
            this.emitFile({
                type: "asset",
                fileName: MANIFEST_PATH.slice(1),
                source: body(),
            });
        },
        transformIndexHtml() {
            return [
                {
                    tag: "link",
                    attrs: { rel: "manifest", href: MANIFEST_PATH },
                    injectTo: "head" as const,
                },
                ...themeColourTags(surface()),
            ];
        },
    };
};
