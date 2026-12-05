import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "My Music Box",
    short_name: "Music Box",
    description: "A luxury vintage player for your own audio files and YouTube links.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7E8DC",
    theme_color: "#F7E8DC",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
