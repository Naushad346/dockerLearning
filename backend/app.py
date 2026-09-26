from flask import Flask, jsonify, request

app = Flask(__name__)


@app.get("/api/health")
def health():
    return jsonify({"status": "Backend is running"})


@app.post("/api/submit")
def submit():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return jsonify({"success": False, "message": "Expected a JSON object"}), 400

    name = data.get("name", "").strip()
    email = data.get("email", "").strip()
    message = data.get("message", "").strip()
    if not name or not email or not message:
        return jsonify({"success": False, "message": "All fields are required"}), 400

    return jsonify(
        {
            "success": True,
            "message": f"Thank you, {name}. Your message has been received.",
            "data": {"name": name, "email": email, "message": message},
        }
    )


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)