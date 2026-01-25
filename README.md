# RustyBase SDK

**Get Started with the [RustyBase home page](https://rustybase.vercel.app)**

A comprehensive, industry-standard TypeScript/JavaScript SDK for **RustyBase** — providing a seamless interface for CRUD, Aggregation, and Database Management.

## Features

- **Strictly Typed**: Full TypeScript support with comprehensive interfaces.
- **Isomorphic**: Works in Node.js, Browsers, and Deno (uses standard `fetch`).
- **Auto-Auth**: Intelligent header selection and automatic JWT token refresh logic.
- **Dual Build**: Supports both ESM and CommonJS.
- **Aggregation**: Full support for MongoDB-style aggregation pipelines.
- **ObjectId**: Built-in helper for generating 24-char hex IDs.

## Installation

```bash
npm install rustybase-sdk
```

or

```bash
yarn add rustybase-sdk
```

or

```bash
pnpm add rustybase-sdk
```

## Quick Start

### Initialize the Client

You can connect using a connection string or a base URL.

```typescript
import { RustyBaseClient } from "rustybase-sdk";

// Option 1: Connection String
const client = new RustyBaseClient({
  connectionString:
    "rustybase://user:pass@127.0.0.1:3000/my_db?authSource=admin",
});

// Option 2: Base URL + Environment Variables
// (Reads RUSTYBASE_URL or RUSTYBASE_CONN if config is empty)
const client = new RustyBaseClient({ baseUrl: "http://localhost:3000" });
```

### Authentication

The SDK manages authentication automatically. If you provide a connection string, it uses the `X-Connection-String` header. You can also log in manually to use JWT-based authentication.

```typescript
await client.login({
  username: "admin",
  password: "password123",
  database: "admin",
});
// After login, the SDK uses "Authorization: Bearer <token>"
// and handles token refresh automatically.
```

## CRUD Operations

Access databases and collections via a hierarchical API.

```typescript
const db = client.db("my_database");
const users = db.collection("users");

// Insert
const userId = await users.insertOne({
  name: "John Doe",
  role: "developer",
});

// Find
const user = await users.findOne({ name: "John Doe" });
const { documents, total } = await users.find(
  { role: "developer" },
  { limit: 10 },
);

// Update
await users.updateOne(
  { name: "John Doe" },
  { $set: { role: "senior developer" } },
);

// Delete
await users.deleteOne({ name: "John Doe" });
```

## Aggregation

Run complex pipelines using the `aggregate` method.

```typescript
const pipeline = [
  { $match: { status: "active" } },
  { $group: { _id: "$category", total: { $sum: "$amount" } } },
];

const results = await db.collection("orders").aggregate(pipeline);
```

## Detailed API Reference

### `RustyBaseClient`

The main entry point for the SDK. Handles authentication, connection state, and database access.

#### `constructor(config: ClientConfig)`

- `connectionString?: string`: A URI in the format `rustybase://[user:pass@]host:port/database[?authSource=source]`.
- `baseUrl?: string`: The base HTTP URL of the RustyBase server (e.g., `http://localhost:3000`).

The client also looks for environment variables `RUSTYBASE_URL` or `RUSTYBASE_CONN` if no config is provided.

#### **Core Methods**

| Method                             | Returns                  | Description                                                    |
| :--------------------------------- | :----------------------- | :------------------------------------------------------------- |
| `login(credentials: LoginRequest)` | `Promise<LoginResponse>` | Authenticates the user and retrieves JWT tokens.               |
| `db(name: string)`                 | `Database`               | Returns a `Database` instance for operations on a specific DB. |
| `listDatabases()`                  | `Promise<string[]>`      | Retrieves a list of all available databases on the server.     |
| `createDatabase(name: string)`     | `Promise<boolean>`       | Creates a new database.                                        |

#### **Admin Interface (`client.admin`)**

| Method             | Request Type        | Description                                                           |
| :----------------- | :------------------ | :-------------------------------------------------------------------- |
| `createUser(user)` | `CreateUserRequest` | Creates a new system user with specific roles.                        |
| `wipeAllData()`    | -                   | **DANGER**: Wipes all data from the server. Use with extreme caution. |

---

### `Database`

Created via `client.db(name)`.

| Method                     | Returns             | Description                                          |
| :------------------------- | :------------------ | :--------------------------------------------------- |
| `collection(name: string)` | `Collection`        | Returns a `Collection` instance for CRUD operations. |
| `listCollections()`        | `Promise<string[]>` | Lists all collection names within this database.     |

---

### `Collection`

Created via `db.collection(name)`. This is where most data operations occur.

#### **CRUD Methods**

- **`insertOne(doc: Document): Promise<string>`**
  Inserts a single document. Returns the `_id` of the inserted document.

- **`insertMany(docs: Document[]): Promise<InsertResponse>`**
  Inserts multiple documents. Returns an object containing `inserted_ids` and `inserted_count`.

- **`find(filter: Document, options?: FindOptions): Promise<{ documents: Document[], count: number, total: number }>`**
  Retrieves documents matching the filter. Returns `documents`, `count` (in current page), and `total` (total matches).
  - `options.limit`: Max number of documents.
  - `options.skip`: Number of documents to skip.
  - `options.sort`: Sort order (e.g., `{ createdAt: -1 }`).
  - `options.projection`: Fields to include/exclude.

- **`findOne(filter: Document): Promise<Document | null>`**
  Retrieves a single document matching the filter.

- **`updateOne(filter: Document, update: Document, options?: { upsert: boolean }): Promise<UpdateResponse>`**
  Updates a document matching the filter. Returns `matched_count` and `modified_count`.

- **`deleteOne(filter: Document): Promise<DeleteResponse>`**
  Deletes a document matching the filter. Returns `deleted_count`.

#### **Advanced & Schema**

- **`aggregate(pipeline: Document[]): Promise<Document[]>`**
  Executes a MongoDB-style aggregation pipeline.

- **`getSchema(): Promise<SchemaResponse>`**
  Analyzes the collection and returns the inferred schema and document count.

#### **Collection Management**

- **`drop(): Promise<boolean>`**
  Deletes the entire collection.
- **`rename(newName: string): Promise<boolean>`**
  Renames the collection.

---

## Technical Details

### Authentication Interceptor

The SDK implements an automated retry pattern. If a request fails with a `401 Unauthorized` and a `refresh_token` is available, the SDK will:

1. Call `/refresh` to get new tokens.
2. Update internal state.
3. Automatically retry the original request.

### Error Handling

All methods throw `RustyBaseError`.

```typescript
try {
  await client.listDatabases();
} catch (error) {
  if (error instanceof RustyBaseError) {
    console.log(error.status); // HTTP Status (e.g., 401)
    console.log(error.code); // Server-specific error code
    console.log(error.message); // Error description
  }
}
```

### ObjectId Helper

Use the `ObjectId` utility to generate unique identifiers compatible with RustyBase.

```typescript
import { ObjectId } from "rustybase-sdk";
const id = ObjectId.generate(); // returns 24-char hex string
```

## License

ISC
