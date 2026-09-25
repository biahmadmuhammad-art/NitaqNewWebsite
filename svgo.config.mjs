// `npm run svg:optimize` — run on public/svg before inlining or animating an SVG.
export default {
  multipass: true,
  plugins: [
    "preset-default", // svgo 4 keeps viewBox and <title> by default
    // Unique ID prefixes per file, so two inlined SVGs never share a gradient/clipPath id.
    { name: "prefixIds", params: { delim: "-", prefixClassNames: false } },
  ],
};
