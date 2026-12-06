export type BookingErrorCopy = {
  title: string;
  message: string;
};

const BOOKING_ERROR_COPY: Record<string, BookingErrorCopy> = {
  "You can't book your own vehicle.": {
    title: "This is your listing",
    message:
      "You can't request a booking on a vehicle you host. Manage it from the host dashboard instead.",
  },
  "This vehicle is not accepting bookings right now.": {
    title: "Not available",
    message:
      "This vehicle isn't accepting bookings at the moment. Try another listing or check back later.",
  },
  "This vehicle is already booked during the selected period. Try different dates.": {
    title: "Dates unavailable",
    message:
      "Someone else has this vehicle for part of that period. Pick different dates or times.",
  },
  "You already have a pending request for this vehicle in that period.": {
    title: "Request already sent",
    message:
      "You already have a pending request for this vehicle in that time window. Check Trips to track it.",
  },
  "This vehicle has no pricing configured for that duration.": {
    title: "Can't price this trip",
    message:
      "This vehicle doesn't have pricing set up for the selected duration. Try a different length of rental.",
  },
  "End time must be after start time.": {
    title: "Check your dates",
    message: "The end time needs to be after the start time.",
  },
  "Start time can't be in the past.": {
    title: "Start time has passed",
    message: "Pick a start time that's still in the future.",
  },
  "Session expired. Please sign in again.": {
    title: "Session expired",
    message: "Please sign in again to continue.",
  },
};

export function bookingErrorCopy(error: unknown): BookingErrorCopy {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : "";

  if (raw && BOOKING_ERROR_COPY[raw]) {
    return BOOKING_ERROR_COPY[raw];
  }

  for (const [key, copy] of Object.entries(BOOKING_ERROR_COPY)) {
    if (raw.includes(key)) {
      return copy;
    }
  }

  return {
    title: "Could not send request",
    message: raw || "Something went wrong. Please try again.",
  };
}
