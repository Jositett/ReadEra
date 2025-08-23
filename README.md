# ReadEra

A modern, scalable reading platform with real-time collaboration and offline support.

## 🚀 Features

- **Real-time Reading Progress**: Live collaboration and progress tracking
- **Multi-format Content**: Support for EPUB, PDF, and Markdown
- **Offline Reading**: Full offline content caching
- **Advanced Search**: Elasticsearch-powered content search
- **User Management**: Authentication with JWT and OAuth providers
- **Subscription System**: Tiered access with Stripe integration
- **Mobile App**: React Native + Expo for iOS and Android
- **Performance**: Optimized with Redis caching and database indexing

## 🛠️ Tech Stack

### Backend
- **Runtime**: Node.js 20+ with TypeScript 5+
- **Framework**: Fastify with security middleware
- **Database**: PostgreSQL 15+ with Prisma ORM
- **Cache**: Redis 7+ for sessions and caching
- **Search**: Elasticsearch 8+ for content indexing
- **Queue**: BullMQ with Redis for background jobs

### Frontend
- **Framework**: Next.js 14 with App Router
- **UI Library**: React 18 with TypeScript
- **Styling**: Tailwind CSS + Headless UI
- **State Management**: Zustand + React Query
- **Forms**: React Hook Form + Zod validation

### Infrastructure
- **Containerization**: Docker + Docker Compose
- **CI/CD**: GitHub Actions
- **Deployment**: Vercel (frontend) + Railway/Render (backend)
- **Monitoring**: Prometheus + Grafana

## 📋 Prerequisites

- Node.js 20+
- PostgreSQL 15+
- Redis 7+
- Docker & Docker Compose

## 🚀 Quick Start

### Using Docker (Recommended)

1. **Clone the repository**
   ```bash
   git clone https://github.com/your-username/readera.git
   cd readera
   ```

2. **Start infrastructure**
   ```bash
   docker-compose up -d
   ```

3. **Install dependencies**
   ```bash
   npm install
   ```

4. **Set up environment**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

5. **Initialize database**
   ```bash
   npx prisma generate
   npx prisma db push
   ```

6. **Start development server**
   ```bash
   npm run dev
   ```

### Manual Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Set up PostgreSQL and Redis**
   ```bash
   # Create PostgreSQL database
   createdb readera

   # Start Redis (if not using Docker)
   redis-server
   ```

3. **Configure environment**
   ```bash
   cp .env.example .env
   # Edit .env with your database URLs
   ```

4. **Initialize Prisma**
   ```bash
   npx prisma generate
   npx prisma db push
   ```

5. **Start the application**
   ```bash
   npm run dev
   ```

## 📱 Development

### Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm test` - Run tests
- `npm run lint` - Run ESLint
- `npm run typecheck` - Check TypeScript types

### Database Management

- `npm run db:generate` - Generate Prisma client
- `npm run db:push` - Push schema to database
- `npm run db:migrate` - Create and run migrations
- `npm run db:reset` - Reset database
- `npm run db:seed` - Seed database with sample data

### Docker Commands

- `npm run docker:dev` - Start development environment
- `npm run docker:build` - Build production images

## 🔧 Configuration

### Environment Variables

Copy `.env.example` to `.env` and configure:

```env
# Database
DATABASE_URL=postgresql://username:password@localhost:5432/readera

# Redis
REDIS_URL=redis://localhost:6379

# JWT
JWT_SECRET=your-super-secret-jwt-key
JWT_REFRESH_SECRET=your-refresh-secret

# Frontend
FRONTEND_URL=http://localhost:3000
```

See `.env.example` for all available options.

## 🏗️ Project Structure

```
readera/
├── src/
│   ├── server.ts              # Main server entry point
│   ├── plugins/               # Fastify plugins
│   ├── routes/                # API route handlers
│   ├── services/              # Business logic services
│   ├── lib/                   # Utility libraries
│   ├── types/                 # TypeScript type definitions
│   └── utils/                 # Helper functions
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── seed.ts               # Database seeding
├── .github/
│   └── workflows/            # GitHub Actions CI/CD
├── docker-compose.yml        # Docker services
├── Dockerfile               # Application container
└── package.json            # Dependencies and scripts
```

## 🚀 Deployment

### Production Deployment

1. **Build the application**
   ```bash
   npm run build
   ```

2. **Using Docker**
   ```bash
   docker build -t readera .
   docker run -p 4000:4000 readera
   ```

3. **Environment Configuration**
   - Set `NODE_ENV=production`
   - Configure production database URL
   - Set secure JWT secrets
   - Configure external services (AWS S3, Stripe, etc.)

### Infrastructure Deployment

- **Frontend**: Deploy to Vercel
- **Backend**: Deploy to Railway or Render
- **Database**: Use managed PostgreSQL (AWS RDS, Google Cloud SQL, etc.)
- **Cache**: Use managed Redis (Redis Cloud, AWS ElastiCache, etc.)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 📞 Support

For support, email support@readera.com or join our Discord community.

---

Built with ❤️ using modern web technologies