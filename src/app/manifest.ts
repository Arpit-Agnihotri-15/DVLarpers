import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sanjaya Visual Assistant",
    short_name: "Sanjaya",
    start_url: "/",
    display: "standalone",
    background_color: "#faf8f0",
    theme_color: "#10483b",
    icons: [192, 512].map((size) => ({
      src: "/icon-" + size + ".png",
      sizes: size + "x" + size,
      type: "image/png",
    })),
  };
}
