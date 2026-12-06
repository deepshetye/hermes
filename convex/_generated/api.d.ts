/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as admin from "../admin.js";
import type * as auth from "../auth.js";
import type * as bookingRequests from "../bookingRequests.js";
import type * as carpool from "../carpool.js";
import type * as coHosts from "../coHosts.js";
import type * as files from "../files.js";
import type * as hostBookings from "../hostBookings.js";
import type * as hostDashboard from "../hostDashboard.js";
import type * as hostVehicles from "../hostVehicles.js";
import type * as marketplace from "../marketplace.js";
import type * as places from "../places.js";
import type * as riderTrips from "../riderTrips.js";
import type * as vehicleImages from "../vehicleImages.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  admin: typeof admin;
  auth: typeof auth;
  bookingRequests: typeof bookingRequests;
  carpool: typeof carpool;
  coHosts: typeof coHosts;
  files: typeof files;
  hostBookings: typeof hostBookings;
  hostDashboard: typeof hostDashboard;
  hostVehicles: typeof hostVehicles;
  marketplace: typeof marketplace;
  places: typeof places;
  riderTrips: typeof riderTrips;
  vehicleImages: typeof vehicleImages;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
