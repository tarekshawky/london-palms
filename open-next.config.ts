import { defineCloudflareConfig } from "@opennextjs/cloudflare";

// Every page is rendered on request from the content store, so no Next.js page cache is needed.
export default defineCloudflareConfig({});
