# ReadEra Development Guide

This comprehensive guide provides all the information developers need to work with the ReadEra project effectively.

## 🚀 Quick Start

### Prerequisites
- Node.js 20+ (managed via `.nvmrc`)
- Docker & Docker Compose
- Git

### 1. Environment Setup

```bash
# Clone the repository
git clone https://github.com/your-username/readera.git
cd readera

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Edit environment variables as needed
# DATABASE_URL, JWT_SECRET, etc.
```

### 2. Database Setup

```bash
# Option 1: Using Docker (Recommended)
docker-compose up -d postgres redis elasticsearch

# Option 2: Local PostgreSQL
# Make sure PostgreSQL is running locally

# Generate Prisma client
npx prisma generate

# Push schema to database
npx prisma db push

# (Optional) Seed with sample data
npx prisma db seed
```

### 3. Start Development Server

```bash
# Backend only
npm run dev

# Or with Docker (full stack)
docker-compose up

# Access points:
# - API: http://localhost:4000
# - Health check: http://localhost:4000/health
```

## 🏗️ Development Workflow

### Daily Development Cycle

1. **Pull latest changes**
   ```bash
   git pull origin main
   ```

2. **Install any new dependencies**
   ```bash
   npm install
   ```

3. **Start development environment**
   ```bash
   docker-compose up -d
   npm run dev
   ```

4. **Make changes and test**
   ```bash
   # Run tests
   npm test

   # Type check
   npm run typecheck

   # Lint code
   npm run lint
   ```

5. **Commit changes**
   ```bash
   git add .
   git commit -m "feat: your feature description"
   git push origin feature/your-branch
   ```

### Code Quality Gates

Before pushing code, ensure:
- ✅ All tests pass: `npm test`
- ✅ TypeScript compilation: `npm run typecheck`
- ✅ Linting passes: `npm run lint`
- ✅ No security vulnerabilities: `npm audit`

## 🗄️ Database Development

### Schema Changes

```bash
# When modifying prisma/schema.prisma:
npx prisma db push  # Development (resets data)
# OR
npx prisma migrate dev  # Production-ready migrations
```

### Database Operations

```bash
# Generate Prisma client after schema changes
npm run db:generate

# Push schema (development)
npm run db:push

# Create migration (production)
npm run db:migrate

# Reset database (development)
npm run db:reset

# Seed database
npm run db:seed
```

### Database Best Practices

1. **Always use Prisma Client** - Never write raw SQL
2. **Use transactions** for related operations
3. **Implement proper error handling**
4. **Add database indexes** for performance
5. **Use proper foreign key constraints**

## 🧪 Testing

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Generate coverage report
npm run test:coverage
```

### Writing Tests

```typescript
// Example test structure
import { describe, it, expect } from '@jest/globals'
import { FastifyInstance } from 'fastify'
import { buildApp } from '../src/server'

describe('API Tests', () => {
  let app: FastifyInstance

  beforeAll(async () => {
    app = await buildApp()
  })

  afterAll(async () => {
    await app.close()
  })

  it('should return health check', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/health'
    })

    expect(response.statusCode).toBe(200)
    expect(response.json()).toHaveProperty('status', 'ok')
  })
})
```

### Test Categories

1. **Unit Tests**: Individual functions/components
2. **Integration Tests**: API endpoints with database
3. **E2E Tests**: Full user workflows
4. **Performance Tests**: Load and stress testing

## 🔧 Development Scripts

### Available NPM Scripts

```bash
# Development
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server

# Code Quality
npm run lint         # Run ESLint
npm run lint:fix     # Fix linting issues
npm run typecheck    # TypeScript type checking
npm run format       # Format code with Prettier

# Testing
npm test             # Run all tests
npm run test:watch   # Watch mode testing
npm run test:coverage # Generate coverage report

# Database
npm run db:generate  # Generate Prisma client
npm run db:push      # Push schema to database
npm run db:migrate   # Create migration
npm run db:reset     # Reset database
npm run db:seed      # Seed database

# Docker
npm run docker:dev   # Start development environment
npm run docker:build # Build Docker images
npm run docker:down  # Stop Docker services
```

## 🐳 Docker Development

### Docker Commands

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down

# Rebuild specific service
docker-compose up -d --build app

# Access database
docker-compose exec postgres psql -U readera -d readera
```

### Docker Services

- **postgres**: PostgreSQL 15 database
- **redis**: Redis for caching and sessions
- **elasticsearch**: Search engine
- **app**: Main application

### Docker Best Practices

1. **Use multi-stage builds** for smaller images
2. **Mount volumes** for development hot-reload
3. **Use health checks** for service dependencies
4. **Set proper resource limits**
5. **Use environment-specific configs**

## 🚀 Deployment

### Environment Variables

Required for production:
```env
# Database
DATABASE_URL=postgresql://user:pass@host:5432/db

# JWT
JWT_SECRET=your-production-jwt-secret
JWT_REFRESH_SECRET=your-production-refresh-secret

# Frontend
FRONTEND_URL=https://yourdomain.com
NEXTAUTH_URL=https://yourdomain.com

# Security
NODE_ENV=production
LOG_LEVEL=info
```

### Deployment Options

#### Option 1: Vercel + Railway (Recommended)

1. **Frontend**: Deploy to Vercel
   ```bash
   vercel --prod
   ```

2. **Backend**: Deploy to Railway
   - Connect GitHub repository
   - Set environment variables
   - Deploy automatically

#### Option 2: Docker Deployment

```bash
# Build and run with Docker
docker build -t readera .
docker run -p 4000:4000 readera

# Or use Docker Compose for production
docker-compose -f docker-compose.prod.yml up -d
```

#### Option 3: Manual Deployment

```bash
# Install dependencies
npm ci --only=production

# Build application
npm run build

# Start server
npm start
```

## 🔍 Debugging

### Common Issues

#### 1. Database Connection Issues
```bash
# Check if PostgreSQL is running
docker-compose ps postgres

# View database logs
docker-compose logs postgres

# Test connection
npx prisma db push
```

#### 2. Build Errors
```bash
# Clear node_modules and reinstall
rm -rf node_modules package-lock.json
npm install

# Clear TypeScript cache
rm -rf dist/

# Check TypeScript errors
npm run typecheck
```

#### 3. Environment Issues
```bash
# Validate environment file
node -e "require('dotenv').config(); console.log('DATABASE_URL:', !!process.env.DATABASE_URL)"

# Check all required variables
node -e "console.log('Missing:', Object.keys(require('./.env.example')).filter(k => !process.env[k]))"
```

### Debugging Tools

1. **VS Code Debugger**: Use launch.json for debugging
2. **Database GUI**: pgAdmin, DBeaver, or Prisma Studio
3. **API Testing**: Postman, Insomnia, or Thunder Client
4. **Logging**: Pino logger with pretty printing in development

## 📝 Contributing

### Contribution Workflow

1. **Fork the repository**
2. **Create feature branch**
   ```bash
   git checkout -b feature/your-feature-name
   ```

3. **Make changes following conventions**
   - Use TypeScript for all new code
   - Write tests for new functionality
   - Update documentation as needed
   - Follow existing code style

4. **Test thoroughly**
   ```bash
   npm test
   npm run lint
   npm run typecheck
   ```

5. **Submit pull request**
   - Provide clear description
   - Reference related issues
   - Include screenshots if applicable

### Code Standards

#### TypeScript
- Use strict TypeScript configuration
- Define proper types for all functions
- Use interfaces for complex objects
- Avoid `any` type

#### Code Style
- Follow ESLint configuration
- Use Prettier for formatting
- Use meaningful variable names
- Write clear, concise comments

#### Testing
- Write unit tests for utilities
- Write integration tests for APIs
- Maintain test coverage above 80%
- Use descriptive test names

## 📊 Monitoring & Performance

### Performance Monitoring

```typescript
// Enable performance monitoring
import { metrics } from '@/lib/monitoring'

// Track custom metrics
metrics.httpRequests.inc({ method: 'GET', route: '/api/users', status: 200 })
metrics.readingTime.observe(25) // 25 minutes reading time
```

### Logging

```typescript
// Use structured logging
app.log.info({
  userId: 'user123',
  action: 'book_opened',
  bookId: 'book456',
  timestamp: new Date().toISOString()
})
```

### Health Checks

```bash
# API health check
curl http://localhost:4000/health

# Database health check
curl http://localhost:4000/health/db
```

## 🔐 Security

### Development Security

1. **Never commit secrets** to version control
2. **Use environment variables** for configuration
3. **Validate input data** on all endpoints
4. **Implement rate limiting** for API endpoints
5. **Use HTTPS** in production

### Security Best Practices

```typescript
// Input validation example
import { z } from 'zod'

const userSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3).max(50),
  password: z.string().min(8)
})

// Rate limiting
await fastify.register(rateLimit, {
  max: 100,
  timeWindow: '15 minutes'
})
```

## 📚 Additional Resources

### Documentation
- [Fastify Documentation](https://www.fastify.io/docs/)
- [Prisma Documentation](https://www.prisma.io/docs/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Docker Compose](https://docs.docker.com/compose/)

### Tools & Services
- [VS Code](https://code.visualstudio.com/) - Recommended editor
- [GitHub](https://github.com/) - Version control and CI/CD
- [Railway](https://railway.app/) - Backend deployment
- [Vercel](https://vercel.com/) - Frontend deployment

---

**Happy coding!** 🎉

For questions or support, please open an issue on GitHub or contact the development team.