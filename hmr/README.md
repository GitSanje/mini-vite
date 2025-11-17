
## 1️⃣ What HMR is ?

**HMR** is a mechanism used in modern frontend tooling (like Vite, Webpack) that allows **updating modules in the browser without doing a full page reload**.

* Instead of reloading the whole page, only the module that changed is replaced.
* This keeps **application state** (like React component state) intact.

---

## 2️⃣ Core concepts

1. **Dev server**

   * Watches files for changes (via `fs.watch` or `chokidar`).
   * When a file changes, it **sends a message to the browser** using WebSockets.

2. **Client in browser**

   * Listens to the WebSocket messages from the dev server.
   * When it receives an “update” message, it fetches the new module (ESM) and replaces it in memory.

3. **Module graph**

   * Dev tools maintain a **graph of module dependencies**.
   * When module A changes, the server can figure out which modules depend on A and only reload them if necessary.
