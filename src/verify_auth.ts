import { RustyBaseClient } from "./client";
import { signRequest } from "./utils/crypto";

async function verify() {
  console.log("--- Verifying Connection String Parsing ---");
  const connWithSession =
    "rustybase://diptanshu:session:abc123token@localhost:3001/mydb?authSource=admin";
  const client = new RustyBaseClient({ connectionString: connWithSession });

  // Accessing private fields for verification (using casting)
  const credentials = (client as any)._parsedCredentials;
  console.log("Parsed Credentials:", credentials);

  if (
    credentials.username === "diptanshu" &&
    credentials.password === "session:abc123token"
  ) {
    console.log("✅ Connection string parsing works with session: prefix");
  } else {
    console.log("❌ Connection string parsing failed");
    console.log(`Expected username: diptanshu, got: ${credentials.username}`);
    console.log(
      `Expected password: session:abc123token, got: ${credentials.password}`,
    );
  }

  console.log("\n--- Verifying HMAC Signing Logic ---");
  const token = "test-token";
  const method = "POST";
  const path = "/db/mydb/collection/users/find";
  const body = JSON.stringify({ name: "test" });

  const { signature, timestamp } = await signRequest(token, method, path, body);
  console.log("Signature:", signature);
  console.log("Timestamp:", timestamp);

  console.log("\n--- Verifying Request Headers ---");
  const client2 = new RustyBaseClient({
    connectionString: connWithSession,
    useRequestSigning: true,
  });

  // Set access token manually for test
  (client2 as any)._accessToken = "test-token";

  const mockFetch = async (url: string, init: any) => {
    console.log("Request URL:", url);
    console.log("Request Headers:", init.headers);
    return {
      status: 200,
      ok: true,
      json: async () => ({ success: true }),
    };
  };

  (globalThis as any).fetch = mockFetch;

  await client2.request("/test-path", {
    method: "POST",
    body: JSON.stringify({ key: "value" }),
  });

  console.log("✅ Request header verification complete (check output above)");
}

verify().catch(console.error);
