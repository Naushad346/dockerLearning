import re
from datetime import date

from flask import Flask, jsonify, request

app = Flask(__name__)

PRODUCTS = [
    {"id": "p-101", "name": "Atlas Wireless Headphones", "price": 129.99, "category": "Audio", "stock": 12},
    {"id": "p-102", "name": "Orbit Mechanical Keyboard", "price": 89.00, "category": "Accessories", "stock": 8},
    {"id": "p-103", "name": "Studio USB-C Microphone", "price": 159.50, "category": "Audio", "stock": 5},
    {"id": "p-104", "name": "Summit Laptop Stand", "price": 54.95, "category": "Accessories", "stock": 20},
]

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
DEMO_ACCOUNT = {"email": "manager@example.com", "password": "Playwright123!"}


def json_object():
    data = request.get_json(silent=True)
    if not isinstance(data, dict):
        return None, (jsonify({"success": False, "message": "Expected a JSON object"}), 400)
    return data, None


def clean_text(data, field, label, maximum=200):
    value = data.get(field)
    if not isinstance(value, str) or not value.strip():
        return None, f"{label} is required."
    value = value.strip()
    if len(value) > maximum:
        return None, f"{label} must be {maximum} characters or fewer."
    return value, None


@app.get("/api/health")
def health():
    return jsonify({"status": "Backend is running"})


@app.get("/api/products")
def products():
    return jsonify({"success": True, "products": PRODUCTS})


@app.post("/api/auth/login")
def login():
    data, error = json_object()
    if error:
        return error

    email, email_error = clean_text(data, "email", "Email", 254)
    password, password_error = clean_text(data, "password", "Password", 128)
    errors = {}
    if email_error:
        errors["email"] = email_error
    elif not EMAIL_PATTERN.fullmatch(email):
        errors["email"] = "Enter a valid email address."
    if password_error:
        errors["password"] = password_error
    elif email == DEMO_ACCOUNT["email"] and password != DEMO_ACCOUNT["password"]:
        errors["password"] = "The password is incorrect."
    elif email != DEMO_ACCOUNT["email"]:
        errors["email"] = "We couldn't find an account with that email."
    if errors:
        return jsonify({"success": False, "message": "Please check your details.", "errors": errors}), 422

    return jsonify({
        "success": True,
        "message": "Welcome back, Alex.",
        "user": {"name": "Alex Morgan", "email": DEMO_ACCOUNT["email"], "role": "Engineering Manager"},
    })


@app.post("/api/cart/validate")
def validate_cart():
    data, error = json_object()
    if error:
        return error
    items = data.get("items")
    if not isinstance(items, list) or not items:
        return jsonify({"success": False, "message": "Your cart is empty.", "errors": {"items": "Add at least one item."}}), 422

    product_map = {product["id"]: product for product in PRODUCTS}
    normalized = []
    errors = {}
    for index, item in enumerate(items):
        if not isinstance(item, dict):
            errors[f"items.{index}"] = "Each cart item must be an object."
            continue
        product = product_map.get(item.get("productId"))
        quantity = item.get("quantity")
        if not product:
            errors[f"items.{index}.productId"] = "This product is not available."
            continue
        if isinstance(quantity, bool) or not isinstance(quantity, int) or quantity < 1:
            errors[f"items.{index}.quantity"] = "Quantity must be a positive whole number."
            continue
        if quantity > product["stock"]:
            errors[f"items.{index}.quantity"] = f"Only {product['stock']} are available."
            continue
        normalized.append({**product, "quantity": quantity, "lineTotal": round(product["price"] * quantity, 2)})
    if errors:
        return jsonify({"success": False, "message": "Some cart items need attention.", "errors": errors}), 422

    total = round(sum(item["lineTotal"] for item in normalized), 2)
    return jsonify({"success": True, "items": normalized, "subtotal": total, "tax": round(total * 0.08, 2), "total": round(total * 1.08, 2)})


@app.post("/api/checkout")
def checkout():
    data, error = json_object()
    if error:
        return error

    errors = {}
    name, name_error = clean_text(data, "name", "Full name", 100)
    email, email_error = clean_text(data, "email", "Email", 254)
    address, address_error = clean_text(data, "address", "Street address", 200)
    city, city_error = clean_text(data, "city", "City", 100)
    postal_code, postal_error = clean_text(data, "postalCode", "Postal code", 20)
    for field, message in (("name", name_error), ("email", email_error), ("address", address_error), ("city", city_error), ("postalCode", postal_error)):
        if message:
            errors[field] = message
    if email and not EMAIL_PATTERN.fullmatch(email):
        errors["email"] = "Enter a valid email address."
    if postal_code and not re.fullmatch(r"[A-Za-z0-9 -]{3,20}", postal_code):
        errors["postalCode"] = "Enter a valid postal code."
    if data.get("paymentMethod") not in {"card", "demo-wallet"}:
        errors["paymentMethod"] = "Choose a supported demo payment method."
    if data.get("terms") is not True:
        errors["terms"] = "Accept the demo order terms to continue."

    delivery = data.get("deliveryDate")
    try:
        delivery_date = date.fromisoformat(delivery) if isinstance(delivery, str) else None
    except ValueError:
        delivery_date = None
    if delivery_date is None or delivery_date < date.today():
        errors["deliveryDate"] = "Choose a valid delivery date that is today or later."

    cart_items = data.get("items")
    if not isinstance(cart_items, list) or not cart_items:
        errors["items"] = "Your cart is empty."
    else:
        product_map = {product["id"]: product for product in PRODUCTS}
        for index, item in enumerate(cart_items):
            if not isinstance(item, dict) or item.get("productId") not in product_map:
                errors[f"items.{index}"] = "This cart item is not available."
                continue
            quantity = item.get("quantity")
            if isinstance(quantity, bool) or not isinstance(quantity, int) or quantity < 1 or quantity > product_map[item["productId"]]["stock"]:
                errors[f"items.{index}.quantity"] = "Choose an available whole-number quantity."
    if errors:
        return jsonify({"success": False, "message": "Please correct the highlighted checkout details.", "errors": errors}), 422

    order_id = f"DEMO-{date.today():%y%m%d}-1042"
    return jsonify({
        "success": True,
        "message": f"Order placed successfully for {name}.",
        "order": {
            "id": order_id,
            "email": email,
            "deliveryDate": delivery_date.isoformat(),
            "shippingAddress": {"street": address, "city": city, "postalCode": postal_code},
            "status": "confirmed",
        },
    }), 201


@app.post("/api/contact")
def contact():
    data, error = json_object()
    if error:
        return error
    name, name_error = clean_text(data, "name", "Name", 100)
    email, email_error = clean_text(data, "email", "Email", 254)
    message, message_error = clean_text(data, "message", "Message", 2000)
    errors = {}
    for field, issue in (("name", name_error), ("email", email_error), ("message", message_error)):
        if issue:
            errors[field] = issue
    if email and not EMAIL_PATTERN.fullmatch(email):
        errors["email"] = "Enter a valid email address."
    if errors:
        return jsonify({"success": False, "message": "Please check your message details.", "errors": errors}), 422
    return jsonify({
        "success": True,
        "message": f"Thanks {name}, your message has been received.",
        "email": email,
        "messageLength": len(message),
    }), 201


@app.post("/api/submit")
def submit():
    return contact()


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000)
