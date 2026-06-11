# ☁️ CloudVault — Cloud File Storage & Sharing Platform

A cloud-based file storage and sharing platform built with **React**, featuring AWS-inspired cloud architecture with S3 object storage, pre-signed URLs, IAM authentication, and CloudWatch monitoring.

![React](https://img.shields.io/badge/React-18-61DAFB?style=flat-square&logo=react)
![Vite](https://img.shields.io/badge/Vite-5-646CFF?style=flat-square&logo=vite)
![AWS](https://img.shields.io/badge/Architecture-AWS_S3_|_RDS_|_IAM_|_CloudWatch-FF9900?style=flat-square&logo=amazonaws)

## 🏗️ Architecture

This project implements a **cloud-native service layer architecture** that mirrors real AWS services:

| Service Layer | Simulated AWS Service | Technology |
|---|---|---|
| `S3Service.js` | AWS S3 Object Storage | IndexedDB |
| `DatabaseService.js` | AWS RDS (PostgreSQL) | localStorage |
| `AuthService.js` | AWS Cognito / IAM | JWT-like tokens |
| `CloudWatchService.js` | AWS CloudWatch | Activity logging |

### Why Service Layer Pattern?

The application uses a **service abstraction layer** — the same pattern used in Spring Boot microservices. Each service is a singleton that encapsulates all data operations. This means:

- Swapping to real AWS SDK calls requires only changing the service implementation
- Components never directly access storage — they go through the service API
- Each service mirrors the exact AWS SDK method signatures (`putObject`, `getObject`, `generatePresignedUrl`)

## ✨ Features

- **File Upload/Download** — Drag & drop with progress tracking (simulates S3 `putObject`)
- **Shareable Links** — Generate pre-signed URLs with configurable expiry (1h to 30 days)
- **Folder Organization** — Create and navigate folders (S3 key prefixes)
- **File Preview** — View images, videos, audio, and text files inline
- **Storage Analytics** — Usage breakdown by file type, upload activity charts
- **Activity Logging** — CloudWatch-style audit trail of all operations
- **User Authentication** — Login/register with JWT-like session tokens
- **Responsive Design** — Works on desktop, tablet, and mobile

## 🚀 Quick Start

```bash
# Clone the repository
git clone https://github.com/Vardhireddysaivardhanreddy/cloud-vault.git
cd cloud-vault

# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## 📁 Project Structure

```
cloud-vault/
├── src/
│   ├── services/           # Cloud service abstractions
│   │   ├── S3Service.js     # AWS S3 (IndexedDB file storage)
│   │   ├── DatabaseService.js   # AWS RDS/PostgreSQL (metadata)
│   │   ├── AuthService.js   # AWS Cognito/IAM (authentication)
│   │   └── CloudWatchService.js # AWS CloudWatch (logging)
│   ├── components/          # React UI components
│   │   ├── Dashboard.jsx    # Main file manager
│   │   ├── FileUpload.jsx   # Drag & drop upload
│   │   ├── FileCard.jsx     # File display (grid/list)
│   │   ├── ShareModal.jsx   # Pre-signed URL generation
│   │   ├── PreviewModal.jsx # File preview
│   │   ├── StorageStats.jsx # Analytics dashboard
│   │   ├── AuthScreen.jsx   # Login/Register
│   │   ├── Header.jsx       # Navigation
│   │   └── Toast.jsx        # Notifications
│   ├── utils/               # Helpers
│   │   ├── formatters.js    # Size/date formatting
│   │   └── constants.js     # App configuration
│   ├── App.jsx              # Root component
│   ├── main.jsx             # Entry point
│   └── index.css            # Design system
├── .github/workflows/
│   └── deploy.yml           # CI/CD to GitHub Pages
└── package.json
```

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite 5
- **Styling**: Vanilla CSS (Glassmorphism dark theme)
- **Icons**: Lucide React
- **Storage**: IndexedDB (S3), localStorage (RDS)
- **Deployment**: GitHub Pages via GitHub Actions

## ☁️ Cloud Concepts Demonstrated

| Concept | Implementation |
|---|---|
| Object Storage (S3) | Files stored as blobs in IndexedDB with keys |
| Pre-signed URLs | Temporary blob URLs with expiry tracking |
| Relational Database (RDS) | Structured metadata in localStorage |
| Authentication (Cognito) | JWT-like tokens with session management |
| Monitoring (CloudWatch) | Activity logging and metrics tracking |
| CI/CD Pipeline | GitHub Actions automated deployment |
| Service Layer Pattern | Abstracted services (swap-ready for AWS SDK) |

## 📄 License

MIT License — feel free to use this project for learning and portfolio purposes.
