const express = require("express");

const app = express();
const port = Number(process.env.PORT) || 3000;
const backendUrl = process.env.BACKEND_URL || "http://localhost:5000";

app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(express.static("public"));

app.get("/health", (_request, response) => {
  response.json({ status: "Frontend is running" });
});

const apiRoutes = new Set([
  "GET /api/health",
  "GET /api/products",
  "POST /api/auth/login",
  "POST /api/cart/validate",
  "POST /api/checkout",
  "POST /api/contact",
]);

async function forwardToBackend(request, response, path) {
  if (!apiRoutes.has(`${request.method} ${path}`)) {
    response.status(404).json({ success: false, message: "API route not found." });
    return;
  }

  try {
    const backendResponse = await fetch(`${backendUrl}${path}`, {
      method: request.method,
      headers: request.method === "POST" ? { "Content-Type": "application/json" } : {},
      body: request.method === "POST" ? JSON.stringify(request.body) : undefined,
      signal: AbortSignal.timeout(5000),
    });
    const result = await backendResponse.text();
    response.status(backendResponse.status);
    response.type(backendResponse.headers.get("content-type") || "application/json");
    response.send(result);
  } catch (error) {
    console.error("Backend request failed:", error.message);
    response.status(502).json({ success: false, message: "The Flask service is unavailable. Please try again shortly." });
  }
}

app.all("/api/*path", (request, response) => forwardToBackend(request, response, request.path));
app.post("/submit", (request, response) => forwardToBackend(request, response, "/api/contact"));

app.listen(port, "0.0.0.0", () => {
  console.log(`Frontend listening on port ${port}`);
});