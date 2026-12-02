

# DeepSlot — Smart Sub-Registrar Appointment System

DeepSlot is a web-based appointment and queue management system designed to make property registration services easier to access. Citizens can explore services, choose an office, book an appointment, and track their appointment details. Staff and administrators can manage appointments and office operations through dedicated dashboards.

The project aims to reduce waiting time, improve appointment organization, and provide a more convenient registration-office experience.

## Features

- **User authentication:** Citizen registration and login, with separate staff login.
- **Office and service discovery:** View available Sub-Registrar Offices and registration services.
- **Appointment booking:** Select an office, service, and available time slot.
- **Appointment management:** View appointment details and track appointment status.
- **Document support:** Upload and manage documents related to appointments.
- **QR-based check-in:** Support appointment check-in using QR codes.
- **Role-based dashboards:** Dedicated views for citizens, officers, and administrators.
- **AI assistance:** Integrated AI features to help users with appointment-related queries.
- **Payment support:** Payment-related functionality for applicable services.

## Technology Stack

| Area | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Backend | Node.js, Express.js |
| Database and data | Supabase, JSON-based demo data |
| Authentication | JWT |
| Payments | Razorpay integration |
| AI | Google Generative AI |
| Styling | CSS, Tailwind CSS |

## Project Structure

```text
DeepSlot-Clean-main/
├── src/                 # Frontend application
├── server/              # Express backend and API routes
├── supabase/            # Database migrations
├── DeepSlot/            # Additional project implementation
├── package.json
└── README.md
```

## Getting Started

### Prerequisites

- Node.js and npm
- Git
- A code editor such as Visual Studio Code

### Installation

Clone the repository and install the project dependencies:

```bash
git clone https://github.com/siddarthaachari/DeepSlot.git
cd DeepSlot
npm install
```

Configure the required environment variables using the provided `.env.example` files before running services that depend on external APIs or credentials.

## Project Status

DeepSlot is an academic full-stack project under development. The repository contains the application source code and supporting configuration files. It is not currently presented as a live, publicly deployed application.

## Author

**Kammara Siddartha Achari**

B.Tech — Computer Science and Engineering  
G. Pulla Reddy Engineering College, Kurnool

- GitHub: [siddarthaachari](https://github.com/siddarthaachari)


