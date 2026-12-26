import { defineManifest } from "@crxjs/vite-plugin";

export default defineManifest({
    manifest_version: 3,
    name: "Client Side Studio",
    version: "0.0.0",
    description: "No description.",
    action: {
        default_popup: "index.html",
        default_title: "Click to open"
    },
    background: {
        service_worker: "src/background.ts",
        type: "module"
    },
    permissions: ["storage", "scripting", "userScripts"],
    host_permissions: ["<all_urls>"]
});