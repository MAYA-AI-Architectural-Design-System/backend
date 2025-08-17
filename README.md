# 🏗️ MAYA AI - Architectural Design System Backend

[![NestJS](https://img.shields.io/badge/NestJS-11.1.3-red.svg)](https://nestjs.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7.3-blue.svg)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-8.16.3-blue.svg)](https://www.postgresql.org/)
[![License](https://img.shields.io/badge/License-UNLICENSED-lightgrey.svg)](LICENSE)

> **MAYA AI** is an intelligent architectural design system that helps users create, manage, and visualize architectural projects with AI-powered assistance. This repository contains the backend API built with NestJS.

## 📋 Table of Contents

- [🚀 Features](#-features)
- [🛠️ Tech Stack](#️-tech-stack)
- [📁 Project Structure](#-project-structure)
- [⚡ Quick Start](#-quick-start)
- [🔧 Installation](#-installation)
- [🌍 Environment Variables](#-environment-variables)
- [🗄️ Database Setup](#️-database-setup)
- [🚀 Running the Application](#-running-the-application)
- [📚 API Documentation](#-api-documentation)
- [🧪 Testing](#-testing)
- [📦 Project Modules](#-project-modules)
- [🔐 Authentication & Security](#-authentication--security)
- [📧 Email Integration](#-email-integration)
- [☁️ Cloud Services](#️-cloud-services)
- [🤝 Contributing](#-contributing)
- [📄 License](#-license)

## 🚀 Features

- **🔐 Multi-Authentication System**: JWT, Google OAuth, GitHub OAuth, and local authentication
- **👥 User Management**: Complete user CRUD operations with role-based access control
- **🏗️ Project Management**: Create, manage, and export architectural projects
- **💬 AI Chat System**: Interactive chat interface for AI assistance
- **👨‍💼 Admin Panel**: Comprehensive admin dashboard with audit logs and system settings
- **📧 Email Notifications**: Automated email system for user communications
- **🖼️ Image Processing**: Cloudinary integration for image storage and management
- **📊 Data Export**: ZIP file generation for project exports
- **🛡️ Security Features**: Rate limiting, CORS, Helmet, and input validation
- **📱 Multi-Platform Support**: RESTful API supporting web and mobile applications

## 🛠️ Tech Stack

### **Backend Framework**

- **NestJS 11.1.3** - Progressive Node.js framework for building scalable server-side applications
- **TypeScript 5.7.3** - Typed JavaScript for better development experience

### **Database & ORM**

- **PostgreSQL 8.16.3** - Advanced open-source relational database
- **TypeORM 0.3.25** - Object-Relational Mapping for TypeScript and JavaScript

### **Authentication & Security**

- **Passport.js** - Authentication middleware for Node.js
- **JWT** - JSON Web Tokens for stateless authentication
- **bcrypt** - Password hashing library
- **Helmet** - Security middleware for Express

### **External Services**

- **Cloudinary** - Cloud-based image and video management
- **Nodemailer** - Email sending library
- **Google OAuth 2.0** - Google authentication integration
- **GitHub OAuth** - GitHub authentication integration

### **Development Tools**

- **ESLint** - Code linting and formatting
- **Prettier** - Code formatter
- **Jest** - Testing framework
- **Swagger** - API documentation

## 📁 Project Structure

```
maya-backend/
├── src/                          # Source code
│   ├── admin/                    # Admin panel functionality
│   │   ├── admin-auth.controller.ts
│   │   ├── admin-auth.service.ts
│   │   ├── admin.controller.ts
│   │   ├── admin.entity.ts
│   │   ├── admin.module.ts
│   │   ├── admin.service.ts
│   │   ├── decorators/          # Custom decorators
│   │   ├── dto/                 # Data Transfer Objects
│   │   ├── entities/            # Database entities
│   │   ├── guards/              # Route guards
│   │   ├── middleware/          # Custom middleware
│   │   ├── seed-admin.ts        # Admin user seeding
│   │   └── services/            # Admin services
│   ├── auth/                    # Authentication system
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── auth.module.ts
│   │   ├── decorators/          # User decorators
│   │   ├── dto/                 # Auth DTOs
│   │   ├── guards/              # JWT guards
│   │   └── strategies/          # Passport strategies
│   ├── chat/                    # AI chat system
│   │   ├── chat.controller.ts
│   │   ├── chat.entity.ts
│   │   ├── chat.module.ts
│   │   ├── chat.service.ts
│   │   └── message.entity.ts
│   ├── config/                  # Configuration files
│   │   └── configuration.ts
│   ├── mail/                    # Email system
│   │   ├── logo/                # Email templates assets
│   │   ├── templates/           # HTML email templates
│   │   ├── mail.module.ts
│   │   └── mail.service.ts
│   ├── projects/                # Project management
│   │   ├── download.controller.ts
│   │   ├── download.service.ts
│   │   ├── dto/                 # Project DTOs
│   │   ├── exterior.controller.ts
│   │   ├── exterior.entity.ts
│   │   ├── exterior.module.ts
│   │   ├── exterior.service.ts
│   │   ├── floor.controller.ts
│   │   ├── floor.entity.ts
│   │   ├── floor.service.ts
│   │   ├── interior-room.entity.ts
│   │   ├── interior.controller.ts
│   │   ├── interior.entity.ts
│   │   ├── interior.service.ts
│   │   ├── project.entity.ts
│   │   ├── projects.controller.ts
│   │   ├── projects.module.ts
│   │   ├── projects.service.ts
│   │   └── room.entity.ts
│   ├── users/                   # User management
│   │   ├── dto/                 # User DTOs
│   │   ├── user.entity.ts
│   │   ├── users.controller.ts
│   │   ├── users.module.ts
│   │   └── users.service.ts
│   ├── app.controller.ts         # Main application controller
│   ├── app.module.ts            # Root application module
│   ├── app.service.ts           # Main application service
│   └── main.ts                  # Application entry point
├── public/                      # Public assets
│   └── project-exports/         # Generated project exports
├── test/                        # Test files
├── .env                         # Environment variables
├── package.json                 # Dependencies and scripts
├── tsconfig.json               # TypeScript configuration
└── README.md                   # This file
```

## ⚡ Quick Start

### Prerequisites

- **Node.js** (v18 or higher)
- **PostgreSQL** (v12 or higher)
- **npm** or **yarn** package manager

### Quick Setup

```bash
# Clone the repository
git clone https://github.com/MAYA-AI-Architectural-Design-System/backend.git
cd backend

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your configuration

# Start the application
npm run start:dev
```

## 🔧 Installation

### 1. Clone the Repository

```bash
git clone https://github.com/MAYA-AI-Architectural-Design-System/backend.git
cd backend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Environment Setup

```bash
# Copy environment template
cp .env.example .env

# Edit .env file with your configuration
nano .env
```

### 4. Database Setup

```bash
# Create PostgreSQL database
createdb maya_ai_backend

# Or use psql
psql -U postgres
CREATE DATABASE maya_ai_backend;
```

### 5. Run Database Migrations

```bash
# The application uses auto-synchronization in development
# For production, use proper migrations
npm run start:dev
```

## 🌍 Environment Variables

Create a `.env` file in the root directory with the following variables:

```env
# Application
NODE_ENV=development
PORT=3000

# Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=postgres
DB_PASSWORD=your_password
DB_DATABASE=maya_ai_backend

# JWT
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRY=1d

# OAuth - Google
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_CALLBACK_URL=http://localhost:3000/auth/google/callback

# OAuth - GitHub
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret
GITHUB_CALLBACK_URL=http://localhost:3000/auth/github/callback

# Email
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_email_app_password

# Cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Frontend URL
FRONTEND_URL=http://localhost:3001

# Python Backend (if using AI services)
PYTHON_BACKEND_URL=http://localhost:2000

# Gemini AI
GEMINI_API_KEY=your_gemini_api_key
```

## 🗄️ Database Setup

### PostgreSQL Installation

#### Windows

1. Download from [PostgreSQL Official Website](https://www.postgresql.org/download/windows/)
2. Install with default settings
3. Remember the password you set for the `postgres` user

#### macOS

```bash
# Using Homebrew
brew install postgresql
brew services start postgresql

# Create database
createdb maya_ai_backend
```

#### Linux (Ubuntu/Debian)

```bash
sudo apt update
sudo apt install postgresql postgresql-contrib

# Start PostgreSQL service
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Switch to postgres user and create database
sudo -u postgres psql
CREATE DATABASE maya_ai_backend;
CREATE USER maya_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE maya_ai_backend TO maya_user;
\q
```

### Database Connection Test

```bash
# Test connection
psql -h localhost -U postgres -d maya_ai_backend
```

## 🚀 Running the Application

### Development Mode

```bash
# Start with hot reload
npm run start:dev

# Start with debug mode
npm run start:debug
```

### Production Mode

```bash
# Build the application
npm run build

# Start production server
npm run start:prod
```

### Other Commands

```bash
# Format code
npm run format

# Lint code
npm run lint

# Run tests
npm run test

# Run tests with coverage
npm run test:cov

# Run e2e tests
npm run test:e2e

# Seed admin user
npm run seed
```

## 📚 API Documentation

Once the application is running, you can access the interactive API documentation:

- **Swagger UI**: `http://localhost:3000/api`
- **API Base URL**: `http://localhost:3000`

### API Endpoints Overview

#### Authentication (`/auth`)

- `POST /auth/signup` - User registration
- `POST /auth/login` - User login
- `POST /auth/forgot-password` - Password reset request
- `POST /auth/reset-password` - Password reset
- `GET /auth/google` - Google OAuth login
- `GET /auth/github` - GitHub OAuth login

#### Users (`/users`)

- `GET /users/profile` - Get user profile
- `PUT /users/profile` - Update user profile
- `PUT /users/change-password` - Change password

#### Projects (`/projects`)

- `POST /projects` - Create new project
- `GET /projects` - Get user projects
- `GET /projects/:id` - Get specific project
- `PUT /projects/:id` - Update project
- `DELETE /projects/:id` - Delete project

#### Admin (`/admin`)

- `POST /admin/auth/signup` - Admin registration
- `POST /admin/auth/login` - Admin login
- `GET /admin/users` - Get all users
- `GET /admin/audit-logs` - Get audit logs
- `POST /admin/broadcast-email` - Send broadcast emails

#### Chat (`/chat`)

- `POST /chat` - Create new chat
- `GET /chat` - Get user chats
- `POST /chat/:id/messages` - Send message
- `GET /chat/:id/messages` - Get chat messages

## 🧪 Testing

### Running Tests

```bash
# Unit tests
npm run test

# Unit tests with watch mode
npm run test:watch

# Unit tests with coverage
npm run test:cov

# E2E tests
npm run test:e2e

# Test with debug
npm run test:debug
```

### Test Structure

- **Unit Tests**: `*.spec.ts` files alongside source code
- **E2E Tests**: Located in `test/` directory
- **Test Configuration**: `jest-e2e.json` for E2E tests

## 📦 Project Modules

### 1. **Auth Module** (`src/auth/`)

Handles user authentication, registration, and OAuth integration.

**Key Features:**

- JWT-based authentication
- Google OAuth 2.0 integration
- GitHub OAuth integration
- Password reset functionality
- Role-based access control

### 2. **Users Module** (`src/users/`)

Manages user profiles, settings, and account information.

**Key Features:**

- User CRUD operations
- Profile management
- Password change functionality
- User filtering and search

### 3. **Projects Module** (`src/projects/`)

Core module for architectural project management.

**Key Features:**

- Project creation and management
- Interior and exterior design management
- Floor planning
- Room management
- Project export functionality

### 4. **Chat Module** (`src/chat/`)

AI-powered chat system for user assistance.

**Key Features:**

- Real-time chat functionality
- Message history
- AI integration capabilities
- Chat session management

### 5. **Admin Module** (`src/admin/`)

Administrative panel with advanced features.

**Key Features:**

- User management
- System settings
- Audit logging
- Email broadcasting
- Security event monitoring
- Feature flag management

### 6. **Mail Module** (`src/mail/`)

Email notification system.

**Key Features:**

- HTML email templates
- Automated notifications
- Password reset emails
- Welcome emails
- Broadcast messaging

## 🔐 Authentication & Security

### JWT Authentication

- **Token Expiry**: Configurable (default: 1 day)
- **Secret Key**: Environment variable `JWT_SECRET`
- **Bearer Token**: Include in Authorization header

### OAuth Integration

- **Google OAuth 2.0**: For Google account login
- **GitHub OAuth**: For GitHub account login
- **Callback URLs**: Configurable per environment

### Security Features

- **Helmet**: Security headers middleware
- **CORS**: Cross-origin resource sharing configuration
- **Rate Limiting**: Request throttling (configurable)
- **Input Validation**: Class-validator integration
- **Password Hashing**: bcrypt with salt rounds

### Route Protection

```typescript
// JWT Guard for protected routes
@UseGuards(JwtAuthGuard)
@Get('profile')
getProfile(@User() user: any) {
  return user;
}

// Admin Guard for admin-only routes
@UseGuards(AdminGuard)
@Get('admin/users')
getAllUsers() {
  // Admin only functionality
}
```

## 📧 Email Integration

### Email Templates

Located in `src/mail/templates/`:

- `welcome.html` - New user welcome email
- `reset-password.html` - Password reset email
- `change-password.html` - Password change notification
- `login-notification.html` - Login alert
- `notification.html` - General notifications
- `broadcast.html` - Admin broadcast emails

### Email Configuration

```typescript
// Environment variables
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password

// Gmail setup requires App Password
// Enable 2FA and generate App Password
```

## ☁️ Cloud Services

### Cloudinary Integration

- **Image Storage**: Cloud-based image management
- **Transformations**: On-the-fly image processing
- **CDN**: Global content delivery network

### Configuration

```typescript
// Environment variables
CLOUDINARY_CLOUD_NAME = your_cloud_name;
CLOUDINARY_API_KEY = your_api_key;
CLOUDINARY_API_SECRET = your_api_secret;
```

## 🤝 Contributing

We welcome contributions to MAYA AI! Here's how you can help:

### 1. Fork the Repository

```bash
git clone https://github.com/YOUR_USERNAME/backend.git
cd backend
```

### 2. Create a Feature Branch

```bash
git checkout -b feature/amazing-feature
```

### 3. Make Your Changes

- Follow the existing code style
- Add tests for new functionality
- Update documentation as needed

### 4. Commit Your Changes

```bash
git commit -m 'Add amazing feature'
```

### 5. Push to Your Fork

```bash
git push origin feature/amazing-feature
```

### 6. Create a Pull Request

- Go to the original repository
- Click "New Pull Request"
- Select your feature branch
- Add description of changes

### Development Guidelines

- **Code Style**: Use Prettier and ESLint
- **Testing**: Maintain test coverage above 80%
- **Documentation**: Update README for new features
- **Commits**: Use conventional commit messages

## 📄 License

This project is currently **UNLICENSED**. All rights reserved.

---

## 🆘 Need Help?

- **Documentation**: Check the [API docs](http://localhost:3000/api) when running locally
- **Issues**: Report bugs and feature requests on GitHub
- **Discussions**: Join the community discussions

## 🙏 Acknowledgments

- **NestJS Team** - For the amazing framework
- **TypeORM Team** - For the excellent ORM
- **Open Source Community** - For all the amazing packages

---

**Built with ❤️ by the MAYA AI Team**

_Last updated: January 2025_
