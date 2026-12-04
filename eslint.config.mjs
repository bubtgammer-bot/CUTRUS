import next from "eslint-config-next/core-web-vitals";
const config = [...next, { ignores: [".next/**", "tests/**", "public/sw.js"] }];
export default config;
