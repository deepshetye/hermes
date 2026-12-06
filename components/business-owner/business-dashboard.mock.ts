/**
 * Host dashboard preview data — DELETE THIS FILE when wiring real APIs.
 *
 * Integration checklist:
 * 1. Remove this file.
 * 2. Replace `getBusinessDashboardPreviewData()` in host-dashboard-screen.tsx
 *    with Convex queries (hostDashboard.getStats + bookings/trips).
 * 3. Map API responses to the same UI props or update the screen directly.
 */

export type BusinessDashboardAlert = {
  id: string;
  icon: "warning" | "info" | "assignment";
  message: string;
};

export type BusinessDashboardPendingRequest = {
  id: string;
  vehicleTitle: string;
  riderName: string;
  startAt: number;
  endAt: number;
  priceInr: number;
};

export type BusinessDashboardTrip = {
  id: string;
  vehicleTitle: string;
  customerName: string;
  status: "ongoing" | "pickup" | "return";
  startAt: number;
  endAt: number;
};

export type BusinessDashboardData = {
  stats: {
    todayEarningsInr: number;
    weekEarningsInr: number;
    activeListings: number;
    totalVehicles: number;
    pendingRequests: number;
    ongoingTrips: number;
    occupancyPct: number;
  };
  alerts: BusinessDashboardAlert[];
  pendingRequests: BusinessDashboardPendingRequest[];
  todayTrips: BusinessDashboardTrip[];
};

const now = Date.now();
const hour = 60 * 60 * 1000;
const day = 24 * hour;

const MOCK: BusinessDashboardData = {
  stats: {
    todayEarningsInr: 4850,
    weekEarningsInr: 28400,
    activeListings: 2,
    totalVehicles: 3,
    pendingRequests: 2,
    ongoingTrips: 1,
    occupancyPct: 67,
  },
  alerts: [
    {
      id: "alert-rc",
      icon: "warning",
      message: "1 vehicle needs RC upload before it can accept bookings",
    },
  ],
  pendingRequests: [
    {
      id: "req-1",
      vehicleTitle: "Hyundai Creta",
      riderName: "Arjun Mehta",
      startAt: now + 2 * day,
      endAt: now + 4 * day,
      priceInr: 6200,
    },
    {
      id: "req-2",
      vehicleTitle: "Royal Enfield Classic",
      riderName: "Priya Nair",
      startAt: now + day + 3 * hour,
      endAt: now + 2 * day,
      priceInr: 1800,
    },
  ],
  todayTrips: [
    {
      id: "trip-1",
      vehicleTitle: "Hyundai Creta",
      customerName: "Rahul Sharma",
      status: "ongoing",
      startAt: now - 5 * hour,
      endAt: now + 19 * hour,
    },
    {
      id: "trip-2",
      vehicleTitle: "Royal Enfield Classic",
      customerName: "Sneha Reddy",
      status: "pickup",
      startAt: now + 2 * hour,
      endAt: now + 26 * hour,
    },
    {
      id: "trip-3",
      vehicleTitle: "Hyundai Creta",
      customerName: "Vikram Joshi",
      status: "return",
      startAt: now - 2 * day,
      endAt: now + 1 * hour,
    },
  ],
};

/** Preview-only dashboard payload. Remove with `host-dashboard.mock.ts`. */
export function getBusinessDashboardPreviewData(): BusinessDashboardData {
  return MOCK;
}
