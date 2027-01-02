const services = ["images", "thumbnails", "shortener", "imgen"];

// pnpm gen, types only so nothing is added at runtime
export default services.map(service => ({
    input: `https://yiff.rest/api/spec/${service}`,
    output: { path: `lib/generated/${service}`, importFileExtension: ".ts" },
    plugins: ["@hey-api/typescript"],
}));
