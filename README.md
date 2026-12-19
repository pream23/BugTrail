#  BugTrail – Smart Bug Tracking & QA Management Platform

BugTrail is a full-stack MERN application designed to simplify software bug tracking, project management, and quality assurance workflows. It helps teams report bugs, assign tasks, track issue status, collaborate through comments, and monitor project progress through an interactive dashboard.

##  Features

###  Authentication & User Management
- User registration and login.
- JWT-based authentication.
- Role-based access control.
- Admin, Tester, and Developer roles.
- Protected routes and API endpoints.

###  Project Management
- Create, view, update, and manage projects.
- Organize bugs under individual projects.
- Track project progress.

###  Bug Tracking
- Create, update, and delete bug reports.
- Assign bugs to team members.
- Set bug priority and severity.
- Track bug status: Open, In Progress, and Resolved.
- Search, filter, and paginate bug records.
- Unique bug IDs for easy identification.

###  Dashboard
- Interactive dashboard with bug statistics.
- Project and issue summaries.
- Visual analytics and charts.
- Track overall project progress.

###  Collaboration
- Add comments to bug reports.
- Maintain activity history.
- Track changes and updates.

###  Security
- Password hashing.
- JWT authentication.
- Input validation.
- Helmet security middleware.
- CORS configuration.
- Rate limiting.

##  Tech Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite |
| Styling | Tailwind CSS |
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT |
| Charts | Recharts |
| HTTP Client | Axios |
| Icons | Lucide React |
| Testing | Jest / Supertest, MongoDB Memory Server |
| Version Control | Git & GitHub |

##  Application Screenshots

Add your actual application screenshots inside the `screenshots` folder.

### Login Page
<img width="1917" height="1008" alt="image" src="https://github.com/user-attachments/assets/d90bfa99-3b18-470b-b49f-e30d2dfd8d0b" />


### Dashboard
<img width="1906" height="917" alt="image" src="https://github.com/user-attachments/assets/e0a85706-4116-4c74-9ec1-dd96c506448f" />


### Projects
<img width="1912" height="923" alt="image" src="https://github.com/user-attachments/assets/56c63f35-34d6-4f38-825e-476e1a4f4662" />


### Bug Tracking / Kanban Board
<img width="1917" height="1020" alt="image" src="https://github.com/user-attachments/assets/24a32060-4aa1-4222-8957-8b8d29546155" />


### Bug Details
<img width="1915" height="915" alt="image" src="https://github.com/user-attachments/assets/97adf55d-76a3-4914-a17f-3d556c572a46" />


## 📂 Project Structure

```text
BugTrail/
│
├── client/
│   ├── src/
│   │   ├── api/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   └── utils/
│   ├── package.json
│   └── vite.config.js
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── scripts/
│   │   ├── utils/
│   │   └── validators/
│   ├── tests/
│   └── package.json
│
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

## ⚙️ Installation & Setup

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- MongoDB Atlas account or local MongoDB
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/pream23/BugTrail.git
```

```bash
cd BugTrail
```

### 2. Install Dependencies

Install root dependencies:

```bash
npm install
```

Install backend dependencies:

```bash
cd server
npm install
cd ..
```

Install frontend dependencies:

```bash
cd client
npm install
cd ..
```

### 3. Configure Environment Variables

Create a `.env` file inside the `server` directory.

Use the following configuration:

```env
NODE_ENV=development
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
ALLOW_ADMIN_REGISTRATION=false
```

Keep your actual credentials private. Never upload `.env` files to GitHub.

### 4. Run the Application

From the project root directory:

```bash
npm run dev
```

Frontend:

```text
http://localhost:5173
```

Backend API:

```text
http://localhost:5000
```

## 🧪 Testing

Backend API integration tests are included in the project.

Run backend tests:

```bash
cd server
npm test
```

Frontend production build:

```bash
cd client
npm run build
```

**Initial verification results:**
- Backend integration tests: 14/14 passed.
- Frontend production build: Successful.
- Core workflows manually tested, including authentication, project creation, bug creation, status updates, comments, and activity history.

## 🔮 Future Improvements

- Email notifications for bug assignments.
- Real-time updates using Socket.IO.
- File attachments for bug reports.
- Advanced reporting and analytics.
- Deployment with a live demo.

## 👨‍💻 Author

**Pramdhan Kumar**

- GitHub: [@pream23](https://github.com/pream23)
- Project Repository: [BugTrail](https://github.com/pream23/BugTrail)

---

⭐ If you find this project useful, consider giving it a star!

**Built with ❤️ using the MERN Stack.**
