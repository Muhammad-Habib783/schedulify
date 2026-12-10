# Schedulify: CPU Scheduling Simulator

Schedulify is a web app for learning and comparing CPU scheduling algorithms. Enter a set of processes, run an algorithm, follow the execution on a Gantt chart and compare performance metrics.

## Features

### For users
- Create simulations with up to 20 processes
- Visualize execution with play, pause and step controls
- View Gantt charts, including CPU idle time
- Check waiting time, turnaround time, response time and CPU utilization
- Compare scheduling algorithms
- Review simulation history
- Manage your profile and reset a forgotten password

### For administrators
- Manage user accounts
- Enable and manage scheduling algorithms
- Review simulations, analytics and activity logs
- Manage system settings, including maintenance mode
- Access the support and help panel

### General
- Light and dark themes
- Responsive layout
- Protected routes with separate user and admin areas

## Supported Algorithms

| Algorithm | Extra input needed |
|---|---|
| First Come First Served (FCFS) | None |
| Shortest Job First (SJF) | None |
| Shortest Remaining Time First (SRTF) | None |
| Longest Job First (LJF) | None |
| Longest Remaining Time First (LRTF) | None |
| Highest Response Ratio Next (HRRN) | None |
| HRRN (Preemptive) | None |
| Priority Scheduling | Priority |
| Preemptive Priority Scheduling | Priority |
| Round Robin | Time quantum |
| Priority with Round Robin | Priority, time quantum |
| Multilevel Queue (Non-preemptive) | Queue number, time quantum |
| Multilevel Queue (Preemptive) | Queue number, time quantum |

All algorithms also take arrival time and burst time.

### Scheduling rules
- Ties are broken by arrival time, then process ID.
- A smaller priority number means a higher priority.
- A smaller queue number means a higher queue.
- In Round Robin, a new arrival joins the queue before a preempted process.

## Tech Stack

| Area | Technology |
|---|---|
| Frontend | React 19, React Router |
| Build tool | Vite |
| Styling | Tailwind CSS, custom CSS |
| Icons | Lucide React |
| Authentication | Firebase Authentication |
| Database | Cloud Firestore |
| Linting | Oxlint |

## Getting Started

### Prerequisites
- Node.js 22.12 or newer
- npm
- A Firebase project

### 1. Install dependencies

```bash
npm install
```

### 2. Set up Firebase
1. Create a project in the Firebase Console.
2. Enable **Email/Password** sign-in under Authentication.
3. Create a Cloud Firestore database and configure its security rules.
4. Register a web app and copy its configuration values.

### 3. Add environment variables

Create a `.env.local` file in the project root:

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_auth_domain
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
```

### 4. Run the app

```bash
npm run dev
```

Open the URL shown in the terminal, usually `http://localhost:5173`.

### Creating an admin account
New accounts have the `user` role. To create the first admin, sign up, then open that account's document in the Firestore `users` collection and change `role` to `admin`.

## Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Create a production build |
| `npm run preview` | Preview the production build |
| `npm run lint` | Run the linter |

## Project Structure

```text
src/
├── components/   # Charts, common UI and layout components
├── context/      # Authentication and theme state
├── data/         # Scheduling engine and algorithm registry
├── firebase/     # Authentication and data services
├── hooks/        # Custom React hooks
├── layouts/      # User and admin layouts
├── pages/        # Landing, auth, user and admin pages
├── routes/       # Route definitions and protection
├── styles/       # Stylesheets
└── utils/        # Helper functions
```

## Deployment

The project includes a `vercel.json` rewrite for client-side routing. When deploying on Vercel, add the same environment variables in the project settings.

## Author

**Muhammad Habib**
