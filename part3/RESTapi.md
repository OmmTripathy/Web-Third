---
marp: false
theme: default
paginate: true
size: 16:9
header: "REST API Design"
footer: "Express.js • Real-world patterns"
style: |
  section {
    font-family: "Segoe UI", Arial, sans-serif;
    font-size: 26px;
    padding: 50px 60px;
    background: #ffffff;
    color: #1f2937;
  }
  h1 { color: #1d4ed8; font-size: 1.6em; }
  h2 { color: #1d4ed8; border-bottom: 3px solid #bfdbfe; padding-bottom: 6px; }
  strong { color: #b91c1c; }
  code { background: #eff6ff; color: #1e3a8a; border-radius: 4px; }
  pre { font-size: 0.62em; border-radius: 8px; }
  table { font-size: 0.8em; margin: auto; }
  th { background: #1d4ed8; color: #fff; }
  blockquote { border-left: 5px solid #1d4ed8; background: #eff6ff; padding: 6px 16px; }
  section.lead { text-align: center; justify-content: center; background: #1e3a8a; color: #fff; }
  section.lead h1, section.lead h2 { color: #fff; border: none; }
  section.lead code { background: #1d4ed8; color: #fff; }
  section.small pre { font-size: 0.52em; }
  header, footer { color: #6b7280; font-size: 0.5em; }
---

<!-- _class: lead -->
<!-- _paginate: false -->
<!-- _header: "" -->
<!-- _footer: "" -->

# REST API Design
## Patterns that make a backend professional

Built with Node.js + Express

---

## What we will cover

1. Resource naming
2. Nested resources
3. API versioning
4. Pagination
5. Filtering, sorting and searching
6. Authentication: JWT vs Sessions
7. Rate limiting
8. Consistent errors and responses
9. Status codes and validation
10. Idempotency

---

## 1. What is REST API design?

REST API design means deciding **how clients access, create, update and delete resources** in a consistent way.

- A **resource** is an object your API manages (users, products, orders).
- The client talks to it using **URLs** and **HTTP methods**.
- Good design = other developers can guess how your API works.

> Goal: predictable, simple and safe APIs.

---

## 2. Resource naming: the first REST rule

| HTTP method | Endpoint | Meaning |
| ----------- | -------- | ------- |
| GET | `/users` | Get all users |
| GET | `/users/10` | Get user 10 |
| POST | `/users` | Create a user |
| PUT | `/users/10` | Replace user 10 |
| PATCH | `/users/10` | Partially update user 10 |
| DELETE | `/users/10` | Delete user 10 |

The **method** is the action. The **URL** is the thing.

---

## Naming rules used in real projects

**Prefer**

```
/users
/products
/orders
/blog-posts
```

**Avoid**

```
/user
/getUsers
/createProduct
/deleteOrder
```

---

## Naming conventions (cheat sheet)

- Use **nouns**, not verbs.
- Use **plural** names consistently.
- Use **lowercase**.
- Use **hyphens** for multi-word names (`blog-posts`).
- Let **HTTP methods** describe the action.

Why? `POST /users` already says "create a user". Adding `createUser` repeats it.

---

## 3. Nested resources

Nesting shows how resources relate, e.g. `GET /users/1/posts`.

But don't go too deep:

```
/users/1/posts/101/comments/5/replies/7/likes
```

Prefer simpler endpoints when the relationship gets complicated:

```
GET /comments/5/replies
GET /posts/101/likes
```

> Rule of thumb: keep URLs to about 2 levels of nesting.

---

## 4. API versioning: the problem

Version 1 of your endpoint returns:

```
GET /api/users
{ "id": 1, "name": "Omm", "age": 20 }
```

Later you change the response:

```
{ "id": 1, "fullName": "Omm Tripathy" }
```

Your old frontend expects `name`, not `fullName`, so it **breaks**.

This is called a **breaking change**.

---

## API versioning: the solution

Put the version in the URL:

```
/api/v1/users
/api/v2/users
```

**v1**

```
{ "id": 1, "name": "Omm" }
```

**v2**

```
{ "id": 1, "fullName": "Omm Tripathy" }
```

Both versions can **live together temporarily**, so old clients keep working while they migrate.

---

## Versioning in Express

```js
const express = require("express");
const app = express();

app.get("/api/v1/users", (req, res) => {
  res.json({ id: 1, name: "Omm" });
});

app.get("/api/v2/users", (req, res) => {
  res.json({ id: 1, fullName: "Omm Tripathy" });
});

app.listen(3000);
```

Test in Postman:

```
GET http://localhost:3000/api/v1/users
GET http://localhost:3000/api/v2/users
```

---

## 5. Pagination: don't return 1 lakh records at once

Imagine **1,00,000 users** in the database.

```
GET /api/users      <-- bad: returns everything
```

This can use a lot of **memory, bandwidth and processing time**.

Instead, return a **small chunk** per request.

Two common patterns:

1. Offset-based pagination
2. Cursor-based pagination

---

## Pattern 1: Offset-based pagination

- `page` = which page do you want?
- `limit` = how many records per page?

```
GET /api/users?page=2&limit=10
```

Formula used on the server:

```
offset = (page - 1) * limit
```

Page 2, limit 10 means skip the first 10, return the next 10.

---

<!-- _class: small -->

## Offset pagination in Express

```js
app.get("/api/users", async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
  const offset = (page - 1) * limit;

  // Example data instead of a database
  const users = Array.from({ length: 100 }, (_, i) => ({
    id: i + 1,
    name: `User ${i + 1}`,
  }));

  const result = users.slice(offset, offset + limit);

  res.json({
    data: result,
    pagination: { page, limit, total: users.length,
                  totalPages: Math.ceil(users.length / limit) },
  });
});
```

---

## Offset pagination: response

Try: `GET /api/users?page=2&limit=5`

```json
{
  "data": [{ "id": 6, "name": "User 6" }],
  "pagination": {
    "page": 2,
    "limit": 5,
    "total": 100,
    "totalPages": 20
  }
}
```

Notice the **limit is capped at 100** in code, so nobody can ask for a million rows.

---

## Pattern 2: Cursor-based pagination

Used often for large datasets and feeds.

```
GET /api/posts?limit=10&cursor=eyJpZCI6MTAwfQ
```

The server returns the next batch starting after the cursor.

**Why use it?**

- Better for large datasets.
- More stable when records are inserted during pagination.
- Often avoids slow large-offset queries.

---

## 6. Filtering, sorting and searching

Don't create an endpoint for every condition:

```
/getElectronics
/getCheapProducts
/getExpensiveProducts
```

Use **query parameters** instead.

---

## Common query patterns

| Goal | Request |
| ---- | ------- |
| Filter by category | `GET /api/products?category=electronics` |
| Filter by price | `GET /api/products?minPrice=1000&maxPrice=50000` |
| Sort by price | `GET /api/products?sortBy=price&order=asc` |
| Search | `GET /api/products?search=laptop` |

Combine them:

```
GET /api/products?category=electronics&sortBy=price&order=desc&page=1&limit=10
```

---

<!-- _class: small -->

## Filtering in Express

```js
app.get("/api/products", (req, res) => {
  let products = [
    { id: 1, name: "Laptop", price: 50000, category: "electronics" },
    { id: 2, name: "Phone",  price: 20000, category: "electronics" },
    { id: 3, name: "Book",   price: 500,   category: "education" },
  ];

  // Filtering
  if (req.query.category) {
    products = products.filter(p => p.category === req.query.category);
  }
  // Search
  if (req.query.search) {
    const s = req.query.search.toLowerCase();
    products = products.filter(p => p.name.toLowerCase().includes(s));
  }
  // Sorting
  if (req.query.sortBy === "price") {
    products.sort((a, b) =>
      req.query.order === "desc" ? b.price - a.price : a.price - b.price);
  }

  res.json({ success: true, data: products });
});
```

---

## 7. Authentication vs Authorization

**Authentication** answers:

> Who are you?

**Authorization** answers:

> What are you allowed to access?

Two common ways to do authentication:

- **A. Session-based** authentication
- **B. JWT** authentication

---

## Approach A: Session-based authentication

How it works:

1. User logs in with credentials.
2. Server creates a **session** and stores it on the server.
3. Server sends a **session ID cookie** to the browser.
4. Browser sends the cookie with every request.
5. Server looks up the session to know who you are.

Install:

```
npm install express express-session
```

---

<!-- _class: small -->

## Sessions in Express

```js
app.use(express.json());
app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 1000 * 60 * 60, // 1 hour
  },
}));

app.post("/login", (req, res) => {
  // Demo only: verify the password against a database in real code
  const { username } = req.body;
  req.session.user = { id: 1, username };
  res.json({ message: "Login successful" });
});

app.get("/profile", (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ message: "Please login first" });
  }
  res.json({ user: req.session.user });
});
```

---

## Sessions: important notes

This is a **learning example, not production-ready**.

In production you should:

- **Validate credentials** (hash and compare passwords).
- Use a **persistent session store** (e.g. Redis).
- **Regenerate the session ID** after login.

---

## Approach B: JWT authentication

**JWT** = JSON Web Token. Common for APIs where the client sends a token with each request.

A JWT looks like:

```
xxxxx.yyyyy.zzzzz
```

Three parts:

```
Header . Payload . Signature
```

It is sent in this header:

```
Authorization: Bearer <token>
```

---

## Create a JWT in Express

```
npm install jsonwebtoken
```

```js
const jwt = require("jsonwebtoken");

app.post("/login", (req, res) => {
  // Demo only: replace with DB lookup and password check
  const user = { id: 1, username: "omm" };

  const token = jwt.sign(
    { sub: user.id, username: user.username },
    process.env.JWT_SECRET,
    { expiresIn: "15m" }
  );

  res.json({ accessToken: token });
});
```

Tokens **expire** (here after 15 minutes) for safety.

---

<!-- _class: small -->

## Verify a JWT on protected routes

```js
function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;
  const token = authHeader?.startsWith("Bearer ")
    ? authHeader.slice(7)
    : null;

  if (!token) {
    return res.status(401).json({ message: "Authentication required" });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      return res.status(401).json({ message: "Invalid or expired token" });
    }
    req.user = user;
    next();
  });
}

app.get("/profile", authenticateToken, (req, res) => {
  res.json({ user: req.user });
});
```

---

## Test JWT in Postman

1. Send `POST http://localhost:3000/login` with JSON body.
2. Copy the returned `accessToken`.
3. Open a new request: `GET http://localhost:3000/profile`.
4. Go to **Authorization → Bearer Token** and paste the token.
5. Send. The backend now knows who you are.

> The demo does not check the password. Add that before real use.

---

## JWT vs Session

| Feature | Sessions | JWT |
| ------- | -------- | --- |
| User state | Stored on server | Claims stored in token |
| Client sends | Session cookie | Usually Bearer token |
| Revoking access | Straightforward | Needs extra strategy |
| Server storage | Session store needed | None for basic verification |
| Common use | Traditional web apps | APIs, distributed systems |

---

## 8. Rate limiting: prevent API abuse

What if someone sends **10,000 requests per second** to your login API?

It can:

- Overload your backend.
- Consume database resources.
- Enable **brute-force** password attempts.
- Slow things down for other users.

**Rate limiting** restricts how often a client can call your API.

```
npm install express-rate-limit
```

---

<!-- _class: small -->

## Rate limiting in Express

```js
const rateLimit = require("express-rate-limit");

// General limit: 100 requests per 15 minutes
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 100,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    error: { code: "RATE_LIMIT_EXCEEDED",
             message: "Too many requests. Try again later." },
  },
});
app.use("/api", apiLimiter);

// Stricter limit for login: 5 attempts per 15 minutes
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message: { error: "Too many login attempts" },
});
app.use("/login", loginLimiter);
```

---

## 9. Consistent error responses

Imagine three endpoints returning three different error shapes:

```json
{ "message": "User not found" }
```

```json
{ "error": "Invalid input" }
```

```json
{ "success": false, "reason": "Something went wrong" }
```

The frontend developer now needs **different code for each one**. Painful!

---

## A consistent error format

```json
{
  "success": false,
  "error": {
    "code": "USER_NOT_FOUND",
    "message": "User not found",
    "details": null
  }
}
```

**Validation error** (same shape, with details):

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": [{ "field": "email", "message": "Email is required" }]
  }
}
```

---

## 10. API consistency: success responses

**Single item**

```json
{ "success": true, "data": { "id": 1, "name": "Omm" } }
```

**Collection with pagination**

```json
{
  "success": true,
  "data": [{ "id": 1, "name": "Omm" }],
  "pagination": { "page": 1, "limit": 10, "total": 100 }
}
```

Same structure everywhere = easy for clients to use.

---

## Use the correct status codes

Don't return `200 OK` for everything.

| Code | Meaning | Express |
| ---- | ------- | ------- |
| 200 | Successful GET | `res.status(200).json(data)` |
| 201 | Resource created | `res.status(201).json(data)` |
| 204 | Deleted, no body | `res.status(204).send()` |
| 400 | Invalid input | `res.status(400).json(error)` |
| 401 | Not authenticated | `res.status(401).json(error)` |
| 404 | Not found | `res.status(404).json(error)` |

---

## Validate request data

A bad request might look like this:

```json
{ "name": "", "email": "not-an-email", "password": "123" }
```

Your backend should check:

- Required fields
- Data types
- Email format
- Password rules
- Allowed values
- Length limits

Never trust data coming from the client.

---

## Validation with Zod

```
npm install zod
```

```js
const { z } = require("zod");

const userSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  password: z.string().min(8),
});

app.post("/api/users", (req, res) => {
  const result = userSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      error: { code: "VALIDATION_ERROR",
               message: "Invalid request data",
               details: result.error.issues },
    });
  }
  // Use result.data. Hash the password before storing it.
  res.status(201).json({ success: true, message: "User created" });
});
```

---

## 11. Idempotency: a very important real-world pattern

A user clicks the **payment button twice**.

Your API receives `POST /api/payments` **two times**.

Without protection, the user may be **charged twice**.

**Solution:** the client sends a unique key.

```
POST /api/payments
Idempotency-Key: payment-123
```

If the same request is retried with the same key, the server returns the **original result** instead of doing the work again.

---

## Where idempotency matters

- Payments
- Orders
- Booking systems
- Any operation that can be **retried** (network failures, double clicks)

> Same key + same request = same result, no duplicate side effects.

---

## Summary checklist

- [x] Nouns, plural, lowercase, hyphens in URLs
- [x] HTTP methods for actions
- [x] Version your API (`/api/v1/...`)
- [x] Paginate every list endpoint
- [x] Use query params for filter, sort and search
- [x] Pick Sessions or JWT, and secure them properly
- [x] Rate limit, especially login
- [x] One consistent success and error format
- [x] Correct status codes and input validation
- [x] Idempotency for payments and retries

---

<!-- _class: lead -->
<!-- _paginate: false -->

# Thank you