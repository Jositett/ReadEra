# ReadEra Deployment Guide

This guide covers deployment options for the ReadEra platform across different environments.

## 🚀 Quick Start with Docker

### Prerequisites
- Docker and Docker Compose installed
- At least 4GB RAM available
- Ports 3000, 4000, 5432, 6379, 9200 available

### Development Deployment

1. **Clone and setup**
   ```bash
   git clone <repository-url>
   cd readera
   cp .env.example .env
   ```

2. **Start all services**
   ```bash
   docker-compose up -d
   ```

3. **Initialize database**
   ```bash
   # Wait for services to be healthy, then:
   docker-compose exec backend npm run db:push
   docker-compose exec backend npm run db:seed
   ```

4. **Access the application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:4000
   - API Documentation: http://localhost:4000/api

### Production Deployment

1. **Update environment variables**
   ```bash
   # Update .env with production values
   NODE_ENV=production
   JWT_SECRET=your-super-secure-secret
   JWT_REFRESH_SECRET=your-refresh-secret
   NEXTAUTH_SECRET=your-nextauth-secret
   DATABASE_URL=postgresql://user:pass@host:5432/readera
   ```

2. **Build and deploy**
   ```bash
   docker-compose -f docker-compose.prod.yml up -d
   ```

## ☁️ Cloud Deployment Options

### Option 1: Vercel + Railway

**Frontend (Vercel)**
1. Connect your GitHub repository to Vercel
2. Set environment variables:
   ```
   NEXT_PUBLIC_API_URL=https://your-api-domain.railway.app
   NEXTAUTH_URL=https://your-app.vercel.app
   NEXTAUTH_SECRET=your-secret
   ```
3. Deploy automatically on push

**Backend (Railway)**
1. Connect repository to Railway
2. Add PostgreSQL and Redis services
3. Set environment variables:
   ```
   DATABASE_URL=postgresql://...
   REDIS_URL=redis://...
   JWT_SECRET=your-secret
   PORT=4000
   ```

### Option 2: AWS ECS/Fargate

1. **Build and push images**
   ```bash
   # Build images
   docker build -t readera-backend .
   docker build -t readera-frontend ./frontend
   
   # Tag and push to ECR
   docker tag readera-backend:latest <account>.dkr.ecr.<region>.amazonaws.com/readera-backend:latest
   docker push <account>.dkr.ecr.<region>.amazonaws.com/readera-backend:latest
   ```

2. **Create ECS services**
   - Use provided `aws-ecs-task-definition.json`
   - Configure load balancer
   - Set up RDS PostgreSQL and ElastiCache Redis

### Option 3: Google Cloud Run

1. **Deploy backend**
   ```bash
   gcloud run deploy readera-backend \
     --source . \
     --platform managed \
     --region us-central1 \
     --allow-unauthenticated
   ```

2. **Deploy frontend**
   ```bash
   cd frontend
   gcloud run deploy readera-frontend \
     --source . \
     --platform managed \
     --region us-central1 \
     --allow-unauthenticated
   ```

## 🔧 Environment Configuration

### Backend Environment Variables

```env
# Database
DATABASE_URL=postgresql://user:password@host:5432/readera

# Cache & Queue
REDIS_URL=redis://host:6379

# Search
ELASTICSEARCH_URL=http://host:9200

# Authentication
JWT_SECRET=your-super-secret-key
JWT_REFRESH_SECRET=your-refresh-secret

# File Storage (Optional)
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_REGION=us-east-1
AWS_S3_BUCKET=readera-uploads

# Email (Optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Monitoring (Optional)
SENTRY_DSN=your-sentry-dsn
```

### Frontend Environment Variables

```env
# API Configuration
NEXT_PUBLIC_API_URL=http://localhost:4000

# Authentication
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-nextauth-secret

# OAuth Providers (Optional)
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret

# Analytics (Optional)
NEXT_PUBLIC_GA_ID=your-google-analytics-id
```

## 📊 Monitoring & Logging

### Health Checks

- Backend: `GET /health`
- Database: `GET /health/db`
- Redis: `GET /health/redis`
- Elasticsearch: `GET /health/search`

### Logging

All services use structured JSON logging:
- **Development**: Pretty-printed logs
- **Production**: JSON logs for aggregation

### Metrics

Key metrics to monitor:
- Response times
- Error rates
- Database connection pool
- Redis memory usage
- File upload success rates

## 🔒 Security Considerations

### Production Checklist

- [ ] Use strong, unique secrets for all services
- [ ] Enable HTTPS with valid SSL certificates
- [ ] Configure CORS properly
- [ ] Set up rate limiting
- [ ] Enable database connection encryption
- [ ] Use environment variables for all secrets
- [ ] Set up proper backup strategies
- [ ] Configure monitoring and alerting
- [ ] Enable security headers
- [ ] Set up log aggregation

### Database Security

```sql
-- Create read-only user for monitoring
CREATE USER readera_monitor WITH PASSWORD 'secure_password';
GRANT CONNECT ON DATABASE readera TO readera_monitor;
GRANT USAGE ON SCHEMA public TO readera_monitor;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO readera_monitor;
```

## 🚨 Troubleshooting

### Common Issues

1. **Port conflicts**
   ```bash
   # Check what's using the port
   netstat -tulpn | grep :4000
   # Kill the process or change port
   ```

2. **Database connection issues**
   ```bash
   # Test connection
   docker-compose exec postgres psql -U postgres -d readera -c "SELECT 1;"
   ```

3. **Redis connection issues**
   ```bash
   # Test Redis
   docker-compose exec redis redis-cli ping
   ```

4. **File upload issues**
   ```bash
   # Check upload directory permissions
   ls -la uploads/
   chmod 755 uploads/
   ```

### Performance Optimization

1. **Database**
   - Add indexes for frequently queried fields
   - Use connection pooling
   - Enable query logging in development

2. **Redis**
   - Configure appropriate memory limits
   - Set up eviction policies
   - Monitor memory usage

3. **Frontend**
   - Enable Next.js image optimization
   - Use CDN for static assets
   - Implement proper caching headers

## 📈 Scaling

### Horizontal Scaling

1. **Backend**: Run multiple instances behind a load balancer
2. **Database**: Use read replicas for read-heavy workloads
3. **Redis**: Use Redis Cluster for high availability
4. **File Storage**: Use cloud storage (S3, GCS, etc.)

### Vertical Scaling

- Increase CPU/memory for compute-intensive tasks
- Use faster storage for database
- Optimize database queries and indexes

---

For additional support, check the [README.md](README.md) or create an issue in the repository.