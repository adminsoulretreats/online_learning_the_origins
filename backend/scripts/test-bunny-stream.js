
import "dotenv/config";

import { getBunnyStreamConfig } from "../src/config/bunny-stream.js";
import {
  checkBunnyStreamConnection,
} from "../src/services/bunny-stream.service.js";

const run = async () => {
  console.log("Checking Bunny Stream configuration...\n");

  try {
    // Kiểm tra đủ cả 3 credentials.
    getBunnyStreamConfig();

    console.log("Environment configuration: OK");

    // Kiểm tra Library ID và Stream API Key với Bunny.
    const result = await checkBunnyStreamConnection();

    console.log("\nBunny Stream connection successful!");
    console.log("-----------------------------------");
    console.log(`Library ID: ${result.libraryId}`);
    console.log(`Total videos: ${result.totalVideos}`);
    console.log("Token Authentication Key: configured");
    console.log("-----------------------------------");
  } catch (error) {
    console.error("\nBunny Stream connection failed.");

    if (error.statusCode) {
      console.error(`HTTP status: ${error.statusCode}`);
    } else {
      console.error(error.message);
    }

    process.exitCode = 1;
  }
};

run();
