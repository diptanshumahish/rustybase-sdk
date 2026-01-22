import { RustyBaseClient, ObjectId } from "../src/index";

/**
 * Basic CRUD Example for RustyBase SDK
 *
 * Run with: npx ts-node examples/basic-crud.ts
 */
async function runExample() {
  const client = new RustyBaseClient({
    connectionString:
      "rustybase://admin:password123@127.0.0.1:3000/default?authSource=admin",
  });

  try {
    // 1. Authenticate
    console.log("Logging in...");
    await client.login({
      username: "admin",
      password: "password123",
      database: "admin",
    });

    const db = client.db("default");
    const users = db.collection("users");

    // 2. Insert (Create)
    console.log("Inserting a user...");
    const userId = await users.insertOne({
      _id: ObjectId.generate(),
      name: "John Doe",
      email: "john@example.com",
      age: 30,
      tags: ["developer", "typescript"],
    });
    console.log("User inserted with ID:", userId);

    // 3. Find (Read)
    console.log("Finding user...");
    const user = await users.findOne({ email: "john@example.com" });
    console.log("Found user:", user);

    // 4. Update
    console.log("Updating user age...");
    const updateResult = await users.updateOne(
      { _id: user?._id },
      { $set: { age: 31 } },
    );
    console.log("Update result:", updateResult);

    // 5. Delete
    console.log("Deleting user...");
    const deleteResult = await users.deleteOne({ _id: userId });
    console.log("Delete result:", deleteResult);
  } catch (error) {
    console.error("Example failed:", error);
  }
}

runExample();
