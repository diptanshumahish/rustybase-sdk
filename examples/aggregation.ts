import { RustyBaseClient } from "../src/index";

/**
 * Aggregation Pipeline Example
 *
 * Demonstrates complex data processing using the MongoDB-style aggregation framework.
 */
async function runAggregationExample() {
  const client = new RustyBaseClient({
    baseUrl: "http://127.0.0.1:3000",
  });

  await client.login({
    username: "admin",
    password: "password123",
    database: "admin",
  });

  const sales = client.db("default").collection("sales");

  // Insert some sample data
  await sales.insertMany([
    { item: "Laptop", price: 1000, quantity: 2, category: "Electronics" },
    { item: "Mouse", price: 50, quantity: 10, category: "Electronics" },
    { item: "Keyboard", price: 80, quantity: 5, category: "Electronics" },
    { item: "Desk", price: 200, quantity: 1, category: "Furniture" },
    { item: "Chair", price: 150, quantity: 4, category: "Furniture" },
  ]);

  console.log("Running aggregation pipeline...");

  // Simple pipeline: Total revenue per category
  const pipeline = [
    {
      $project: {
        category: 1,
        totalItemSales: { $multiply: ["$price", "$quantity"] },
      },
    },
    {
      $group: {
        _id: "$category",
        totalRevenue: { $sum: "$totalItemSales" },
        avgOrderValue: { $avg: "$totalItemSales" },
      },
    },
  ];

  const results = await sales.aggregate(pipeline);
  console.log("Aggregation Results:");
  console.log(JSON.stringify(results, null, 2));

  // Clean up
  await sales.drop();
}

runAggregationExample().catch(console.error);
