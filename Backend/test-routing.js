
import "dotenv/config";
import {
  calculateRoutes,
  getBestRoute
} from "./src/services/routing.service.js";

const origin = {
  latitude: 21.1458,
  longitude: 79.0882
};

const destination = {
  latitude: 21.1522,
  longitude: 79.0510
};

try {
  const routes = await calculateRoutes(origin, destination);

  console.log("\nROUTES FOUND:");
  console.log(JSON.stringify(routes, null, 2));

  const best = await getBestRoute(origin, destination);

  console.log("\nBEST ROUTE:");
  console.log(JSON.stringify(best, null, 2));
} catch (error) {
  console.error("TEST FAILED:", error.message);
}
