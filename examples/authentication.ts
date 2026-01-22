import { RustyBaseClient } from "../src/index";

/**
 * Authentication and Token Management Example
 *
 * This example demonstrates:
 * 1. Connecting via Connection String
 * 2. Manual Login with JWT
 * 3. Automatic Header selection
 */
async function runAuthExample() {
  // Option A: Connection String (Uses X-Connection-String if not logged in)
  const client = new RustyBaseClient({
    connectionString: "rustybase://admin:password123@127.0.0.1:3000/default",
  });

  console.log("Checking connection status (listing databases)...");
  const dbs = await client.listDatabases();
  console.log("Accessible databases:", dbs);

  // Option B: Manual Login (Switches to Bearer Token (JWT))
  console.log("Performing manual login for JWT auth...");
  const loginInfo = await client.login({
    username: "admin",
    password: "password123",
    database: "admin",
  });

  console.log("Login successful. Message:", loginInfo.message);
  console.log(
    "The client will now automatically use the access_token for all requests.",
  );
  console.log(
    "It will also automatically refresh the token if it receives a 401 Unauthorized.",
  );

  const collections = await client.db("default").listCollections();
  console.log('Collections in "default":', collections);
}

runAuthExample().catch(console.error);
