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

app.post("/submit", async (request, response) => {
  try {
    const backendResponse = await fetch(`${backendUrl}/api/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request.body),
      signal: AbortSignal.timeout(5000),
    });
    const result = await backendResponse.json();
    response.status(backendResponse.status).json(result);
  } catch (error) {
    console.error("Backend request failed:", error.message);
    response.status(502).json({
      success: false,
      message: "The Flask service is unavailable. Please try again shortly.",
    });
  }
});

app.listen(port, "0.0.0.0", () => {
  console.log(`Frontend listening on port ${port}`);
});