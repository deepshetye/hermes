# Travel App Knowledge Base

## Overview

This application is a one-stop travel mobility platform that lets users discover, request, and book multiple transport services from a single product experience.

The core idea is to support both **instant booking** and **demand/request-based** flows across different travel categories. The app currently focuses on three primary services:

- Car pooling
- Taxi booking
- Self-drive car booking

The platform should feel like a unified travel marketplace rather than three disconnected mini-apps.

## Product Vision

The app aims to simplify local and intercity travel by offering multiple mobility options inside one system. Instead of forcing users to install separate apps for ride sharing, taxi booking, and self-drive rentals, the platform provides one place to compare and act.

This allows users to choose the most suitable mode of travel based on:

- Price
- Availability
- Convenience
- Privacy
- Route suitability
- Duration of use

## Core User Actions

Users can interact with the app in two broad ways:

- **Book a service**: The user selects an available option and confirms a booking.
- **Request a service**: The user submits a travel need, and the system tries to match supply or create a fulfillment workflow.

This distinction is important because not every service may be instantly available at all times.

## Service Modules

### 1. Car Pooling

Car pooling is a shared travel model where users can either join an existing trip or create/request a pooled ride.

#### Main user capabilities

- Search available pooled rides
- Publish a trip and offer seats
- Request a pool for a route if no ride is available
- Join a ride with seat selection
- View co-traveler details as allowed by privacy settings
- Track trip status
- Cancel participation subject to rules

#### Typical data points

- Source
- Destination
- Date and time
- Available seats
- Price per seat
- Driver details
- Vehicle details
- Pickup points
- Drop points
- Trip preferences (music, luggage, pets, smoking, gender preference if applicable)

#### Business intent

Car pooling improves vehicle utilization, lowers travel cost, and provides a community-driven travel option.

### 2. Taxi Booking

Taxi booking is an on-demand or scheduled point-to-point transport service where the user books a driver-operated vehicle.

#### Main user capabilities

- Book a taxi instantly
- Schedule a taxi for later
- Choose pickup and drop locations
- View fare estimate
- Select vehicle category
- Track assigned driver and vehicle
- Contact driver through masked communication flows
- Cancel ride subject to cancellation policy
- View trip and payment history

#### Typical taxi categories

- Hatchback
- Sedan
- SUV
- Premium
- Outstation or rental packages

#### Business intent

Taxi booking serves users who want convenience, professional driver support, and direct transportation without self-driving.

### 3. Self-Drive Car Booking

Self-drive car booking allows users to reserve a vehicle and drive it themselves for a defined time period.

#### Main user capabilities

- Browse available cars
- Filter by car type, seating capacity, fuel type, transmission, or pricing
- Select pickup and return times
- Choose package duration
- Upload or verify driving-license-related documents if required
- Pay security deposit if applicable
- Start and end booking based on operational flow
- Extend booking if inventory rules allow
- Review vehicle condition and trip summary

#### Typical inventory attributes

- Vehicle model
- Brand
- Transmission
- Fuel type
- Seating capacity
- Luggage capacity
- Price per hour/day
- Deposit amount
- Pickup hub or delivery availability
- Included distance and extra-km policy

#### Business intent

Self-drive booking gives users flexibility, privacy, and control, especially for tourists, families, and longer-duration needs.

## User Roles

The initial system should assume at least the following user roles:

### End user / traveler

A customer who books or requests services.

### Driver / captain

Relevant mainly for taxi booking and possibly car pooling when a trip owner drives.

### Vehicle owner / fleet partner

Relevant for self-drive inventory and possibly taxi supply.

### Admin / operations

Manages users, trips, vehicles, disputes, support, pricing rules, verification, and service operations.

## User Journey Summary

### Logged-out user

A non-authenticated user may:

- Explore service categories
- Search routes or availability in a limited mode
- View pricing indications
- Read how the platform works
- Start login or sign-up

Sensitive actions such as booking, publishing trips, payments, and profile management should require authentication.

### Logged-in user

An authenticated user may:

- Complete profile
- Save frequent locations
- Book or request services
- Manage upcoming and past trips
- Make payments
- Use offers or wallet features if present
- Access support
- Receive booking and trip notifications

## Booking vs Request Model

The product should treat booking and request as first-class concepts.

### Booking

Booking means supply already exists and the user confirms it immediately.

Examples:

- A user books an available taxi
- A user joins an existing car pool
- A user reserves an available self-drive car

### Request

Request means the user expresses a need that may require matching, approval, or manual/automated fulfillment.

Examples:

- A user requests a car pool on a route with no published trips
- A user requests a taxi for an area with low supply
- A user requests a self-drive vehicle for a date where inventory is not yet confirmed

## Suggested Information Architecture

The app can be organized into these high-level modules:

- Authentication
- Home / discovery
- Car pooling
- Taxi booking
- Self-drive booking
- Bookings / trips
- Payments
- Notifications
- Profile
- Support
- Admin / operations backend

## Key Screens

### Common screens

- Splash screen
- Onboarding
- Login
- Sign up
- OTP / verification
- Home dashboard
- Search results
- Booking details
- Payment flow
- Booking confirmation
- Active trip tracking
- Trip history
- Profile
- Support / help center

### Car pooling screens

- Pool search
- Offer a ride
- Request a ride
- Ride details
- Join confirmation

### Taxi booking screens

- Pickup/drop selection
- Fare estimate
- Vehicle category selection
- Driver assigned
- Live trip tracking

### Self-drive screens

- Car listing
- Car detail page
- KYC / license verification
- Reservation summary
- Pickup / return checklist

## Shared Domain Entities

These entities are likely to appear across modules:

- User
- Profile
- Service type
- Booking
- Request
- Trip
- Vehicle
- Driver
- Route
- Location
- Payment
- Refund
- Offer / coupon
- Notification
- Review / rating
- Support ticket
- Verification document

## Booking Lifecycle

A generic lifecycle can be reused across services with service-specific adjustments.

### Common states

- Draft
- Requested
- Pending confirmation
- Confirmed
- Assigned
- In progress
- Completed
- Cancelled
- Failed
- Refunded

Not every service will use every state in the same way, but the mental model should stay consistent.

## Payments

The platform should support a flexible payment layer for multiple service types.

### Potential payment capabilities

- Online prepaid booking
- Partial payment
- Wallet or credits
- Security deposit for self-drive
- Refund processing
- Coupon discounts
- Trip invoice generation

## Trust and Safety

Because the app deals with transportation, identity, and payments, trust features are critical.

### Important trust layers

- Mobile number verification
- Identity verification where required
- Driving license verification for self-drive
- Driver and vehicle verification
- Ratings and reviews
- Emergency or SOS support
- Trip-sharing features
- Masked calling/chat
- Fraud and abuse monitoring

## Notifications

The app should notify users at each important service event.

### Example notification events

- Login or account verification
- Booking created
- Request submitted
- Booking confirmed
- Driver assigned
- Trip reminder
- Trip started
- Trip completed
- Cancellation or refund update
- Promotional offers

## Operational Considerations

A production-grade system for this app will eventually need:

- Real-time availability updates
- Matching logic for requests and supply
- Pricing and surge rules
- Location and maps integration
- Identity/KYC verification flows
- Driver and vehicle onboarding
- Payment gateway integration
- Cancellation and refund policies
- Customer support tooling
- Analytics and event tracking

## Suggested Product Principles

The product should follow these principles:

- Unified experience across all travel services
- Fast booking with minimal friction
- Clear distinction between booking and requesting
- Transparent pricing and policies
- High trust and safety standards
- Strong operational visibility for admins
- Scalable architecture for adding more travel services later

## Future Expansion Areas

The platform can later expand into adjacent travel services such as:

- Bus booking
- Bike rentals
- Airport transfers
- Tour packages
- Hotel discovery
- Corporate travel
- Subscription or commute passes

## Short Positioning Statement

A one-stop travel app for booking or requesting car pooling, taxis, and self-drive cars through a single unified platform.

## One-Line Internal Summary

A multi-service mobility marketplace where users can discover, book, or request travel options depending on availability and travel intent.
