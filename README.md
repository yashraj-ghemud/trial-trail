# Rembish - Smart Reimbursement Management System

A comprehensive expense management system with intelligent OCR scanning, multi-currency support, and automated approval workflows.

## 🚀 Features

### ✅ Completed Modules (0-5)

#### 🔐 Authentication System
- JWT-based authentication with secure password hashing
- Role-based access control (Admin, Manager, Employee)
- Beautiful login/signup with country selection and currency detection
- Session management with automatic token refresh

#### 📊 Admin Dashboard
- Complete user management with CRUD operations
- Real-time statistics and user analytics
- Advanced search and filtering capabilities
- Role assignment and manager assignment
- Beautiful responsive interface with animations

#### 💳 Expense Submission
- **Smart OCR Scanning** - Tesseract.js integration for receipt processing
- **Multi-currency Support** - Real-time exchange rate conversion
- **Auto-fill Detection** - Automatically extract amount, date, and vendor from receipts
- **Two-column Layout** - Form on left, scanner on right
- **Smart Validation** - Comprehensive form validation with error handling

#### 🔔 Real-time Notifications
- Live notification system with React Query
- Role-based notification routing
- Mark as read functionality
- Real-time updates every 30 seconds

#### 🎨 Modern UI/UX
- Beautiful dark theme with Tailwind CSS
- Framer Motion animations and transitions
- Responsive design for all devices
- Role-based navigation with active states
- Loading states and error handling

## 🛠️ Tech Stack

### Frontend
- **React 18** with TypeScript
- **Vite** for fast development
- **Tailwind CSS** for styling
- **Zustand** for state management
- **React Query** for server state
- **Framer Motion** for animations
- **Tesseract.js** for OCR
- **Lucide React** for icons
- **Sonner** for toast notifications

### Backend
- **Node.js** with Express
- **Prisma** ORM with SQLite
- **JWT** for authentication
- **bcryptjs** for password hashing
- **Exchange Rate API** integration

## 📁 Project Structure

```
rembish/
├── client/                     # React frontend
│   ├── src/
│   │   ├── components/
│   │   │   ├── layout/          # AppShell, Sidebar, Topbar
│   │   │   └── shared/          # Reusable components
│   │   ├── pages/
│   │   │   ├── auth/            # Login, Signup
│   │   │   ├── admin/           # Admin pages
│   │   │   ├── employee/        # Employee pages
│   │   │   └── manager/         # Manager pages
│   │   ├── hooks/               # Custom React hooks
│   │   ├── lib/                 # Utilities and API
│   │   ├── store/               # Zustand stores
│   │   └── types/               # TypeScript definitions
│   └── package.json
├── server/                     # Node.js backend
│   ├── src/
│   │   ├── controllers/         # Route handlers
│   │   ├── middleware/          # Auth middleware
│   │   ├── routes/              # API routes
│   │   └── services/            # Business logic
│   ├── prisma/
│   │   ├── schema.prisma       # Database schema
│   │   └── dev.db              # SQLite database
│   └── package.json
└── package.json                # Root package.json
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd rembish
   ```

2. **Install dependencies**
   ```bash
   npm run install:all
   ```

3. **Set up environment variables**
   
   Server (server/.env):
   ```
   JWT_SECRET=rembish_super_secret_jwt_2024
   PORT=5000
   CLIENT_URL=http://localhost:5173
   ```

   Client (client/.env):
   ```
   VITE_API_URL=http://localhost:5000/api
   ```

4. **Initialize database**
   ```bash
   cd server
   npx prisma db push
   npx prisma generate
   ```

5. **Start development servers**
   ```bash
   npm run dev
   ```

   This will start both the client (http://localhost:5173) and server (http://localhost:5000).

## 📖 Usage

### 1. **Setup Company**
- Sign up as an admin
- Company is created automatically with detected currency

### 2. **Manage Users** (Admin)
- Add team members with roles (Admin, Manager, Employee)
- Assign managers to employees
- Manage user permissions

### 3. **Submit Expenses** (All Users)
- Upload receipt images for OCR scanning
- System automatically extracts amount, date, and vendor
- Fill in expense details
- Submit for approval

### 4. **Track Expenses** (All Users)
- View personal expense history
- Track approval status
- See approval timeline

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/signup` - Create new account
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user

### Users (Admin only)
- `GET /api/users` - Get all users with stats
- `POST /api/users` - Create new user
- `PATCH /api/users/:id/role` - Update user role
- `PATCH /api/users/:id/manager` - Assign manager
- `PATCH /api/users/:id/toggle-active` - Toggle active status
- `DELETE /api/users/:id` - Delete user

### Expenses
- `POST /api/expenses` - Create new expense
- `GET /api/expenses/mine` - Get user's expenses
- `GET /api/expenses/:id` - Get single expense

### Currency
- `GET /api/currency/exchange-rate?from=USD&to=EUR` - Get exchange rate

### Notifications
- `GET /api/notifications` - Get user notifications
- `PATCH /api/notifications/read-all` - Mark all as read
- `PATCH /api/notifications/:id/read` - Mark as read

## 🎯 Database Schema

### Core Models
- **Company** - Organization details
- **User** - User accounts with roles
- **Expense** - Expense records with OCR data
- **ApprovalRule** - Approval workflow rules
- **ApprovalStep** - Individual approval steps
- **ExpenseApproval** - Approval actions
- **Notification** - User notifications

## 🔐 Security Features

- JWT-based authentication
- Password hashing with bcrypt
- Role-based access control
- Input validation and sanitization
- CORS protection
- SQL injection prevention with Prisma

## 🌟 Advanced Features

### OCR Scanning
- **Smart Text Extraction** - Multiple regex patterns for data extraction
- **Amount Detection** - Supports various currency symbols
- **Date Recognition** - Multiple date format patterns
- **Vendor Identification** - Business name extraction
- **Progress Tracking** - Real-time OCR progress updates

### Currency Conversion
- **Real-time Rates** - Live exchange rate API
- **Caching System** - 1-hour server-side cache
- **Multi-currency Support** - USD, EUR, GBP, INR, JPY, CAD, AUD
- **Automatic Conversion** - Convert to company currency

### Real-time Updates
- **React Query** - Optimistic updates and caching
- **Auto-refresh** - 30-second intervals for notifications
- **Debounced API Calls** - Prevent excessive requests
- **Error Handling** - Comprehensive error states

## 🚧 Roadmap

### Module 6: Approval Engine (In Progress)
- Sequential approval chains
- Conditional approval rules
- Hybrid approval workflows
- Smart approval routing

### Future Modules
- Manager approval queue
- Employee expense history
- Admin dashboard with analytics
- Advanced reporting
- Mobile app development

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🎉 Acknowledgments

- Built with modern web technologies
- OCR powered by Tesseract.js
- Exchange rates from exchangerate-api.com
- UI inspired by modern SaaS applications

---

**Rembish** - Making expense management intelligent and effortless! 💼✨"# trial-trail" 
"# trial-trail" 
