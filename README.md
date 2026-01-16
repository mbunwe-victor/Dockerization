# Smart Campus Platform

A production-grade, Dockerized microservices platform for managing students and courses in a smart campus environment.

## Architecture Overview

This project implements a microservices architecture with the following components:

```
┌─────────────┐
│   Frontend  │ (React + TypeScript)
│   Port:3000 │
└──────┬──────┘
       │
       ▼
┌─────────────┐
│ API Gateway │ (Spring Boot)
│  Port:8080  │
└──────┬──────┘
       │
   ┌───┴───┬──────────────┬──────────────┐
   │       │              │              │
   ▼       ▼              ▼              ▼
┌──────┐ ┌──────┐  ┌──────────────┐  ┌──────────────┐
│Student│ │Course│  │Notification  │  │  PostgreSQL  │
│Service│ │Service│  │   Service   │  │   Database   │
│ :8081 │ │ :8082│  │    :8083    │  │    :5432    │
└──────┘ └───┬──┘  └──────────────┘  └──────┬───────┘
             │                               │
             └───────────────┬───────────────┘
                             │
                    (Service Communication)
```

## Services

### 1. Frontend Dashboard
- **Technology**: React + TypeScript
- **Port**: 3000 (exposed to host)
- **Purpose**: User interface for visualizing and interacting with backend services
- **Features**:
  - View list of students
  - View list of courses
  - Display service health status
  - Real-time updates every 5 seconds

### 2. API Gateway
- **Technology**: Spring Boot (Java 17)
- **Port**: 8080 (exposed to host)
- **Purpose**: Single entry point for all frontend requests
- **Responsibilities**:
  - Routes requests to appropriate backend services
  - Provides unified API interface
  - Handles service discovery using Docker service names

### 3. Student Service
- **Technology**: Spring Boot (Java 17)
- **Port**: 8081 (internal)
- **Purpose**: Manages student data
- **Responsibilities**:
  - CRUD operations for students
  - Stores data in PostgreSQL database
  - Exposes REST endpoints for student management

### 4. Course Service
- **Technology**: Spring Boot (Java 17)
- **Port**: 8082 (internal)
- **Purpose**: Manages courses and enrollments
- **Responsibilities**:
  - CRUD operations for courses
  - Enroll students into courses
  - Validates student existence via Student Service
  - Triggers notifications when students enroll

### 5. Notification Service
- **Technology**: Spring Boot (Java 17)
- **Port**: 8083 (internal)
- **Purpose**: Handles application notifications
- **Responsibilities**:
  - Logs notifications when students enroll in courses
  - Writes logs to mounted volume (`notification_logs`)
  - Provides audit trail for enrollment activities

### 6. PostgreSQL Database
- **Technology**: PostgreSQL 15
- **Port**: 5432 (exposed to host for development)
- **Purpose**: Persistent data storage
- **Features**:
  - Stores student and course data
  - Uses Docker volume for data persistence
  - Automatic schema creation via JPA

## Service Communication

### Internal Communication
All services communicate using **Docker service names** (not IP addresses), which provides:
- **Service Discovery**: Docker DNS automatically resolves service names
- **Reliability**: Services can be restarted with different IPs without breaking communication
- **Scalability**: Easy to scale services horizontally

### Communication Flow Examples

1. **Frontend → API Gateway → Student Service**
   ```
   Frontend (http://localhost:3000)
     → API Gateway (http://api-gateway:8080)
       → Student Service (http://student-service:8081)
         → PostgreSQL (postgres:5432)
   ```

2. **Course Enrollment Flow**
   ```
   Frontend → API Gateway → Course Service
     → Course Service validates student via Student Service
     → Course Service saves enrollment
     → Course Service sends notification to Notification Service
     → Notification Service logs to volume
   ```

## Docker Architecture

### Multi-Stage Dockerfiles

All backend services use **3-stage Dockerfiles**:

1. **Build Stage**: Compiles Java code using Maven
   - Uses `maven:3.9-eclipse-temurin-17` image
   - Downloads dependencies
   - Builds JAR file

2. **Test Stage**: Runs unit tests
   - Uses same Maven image
   - Executes test suite
   - Ensures code quality before deployment

3. **Run Stage**: Lightweight runtime
   - Uses `eclipse-temurin:17-jre-alpine` (minimal JRE)
   - Copies only the built JAR
   - Runs as non-root user for security
   - Includes healthcheck

**Benefits**:
- Smaller final images (only JRE, not full JDK)
- Faster deployments
- Better security (non-root user)
- Tested code in production

### Frontend Multi-Stage Dockerfile

1. **Build Stage**: Compiles React application
   - Uses `node:18-alpine`
   - Installs dependencies
   - Builds production bundle

2. **Run Stage**: Serves with Nginx
   - Uses `nginx:alpine` (lightweight web server)
   - Serves static files
   - Includes gzip compression and security headers

## Health Checks

### Why Health Checks?

Health checks ensure services are **actually ready** to handle requests, not just started:

1. **Dependency Management**: Services wait for dependencies to be healthy
   - Course Service waits for Student Service
   - API Gateway waits for all backend services
   - Frontend waits for API Gateway

2. **Failure Prevention**: Prevents cascading failures
   - If Student Service is unhealthy, Course Service won't start
   - Prevents services from making requests to unavailable services

3. **Reliability**: Docker Compose automatically restarts unhealthy services

### Health Check Implementation

Each service exposes a health endpoint via Spring Boot Actuator:
- **Endpoint**: `/actuator/health`
- **Check Method**: HTTP GET request
- **Intervals**: Every 30 seconds
- **Timeout**: 3-10 seconds
- **Retries**: 3 attempts
- **Start Period**: 40-60 seconds (allows services to initialize)

### Example Health Check
```yaml
healthcheck:
  test: ["CMD", "wget", "--no-verbose", "--tries=1", "--spider", "http://localhost:8081/actuator/health"]
  interval: 30s
  timeout: 10s
  retries: 3
  start_period: 60s
```

## Docker Volumes

### Why Volumes?

Docker volumes provide **persistent storage** that survives container restarts:

1. **PostgreSQL Data Volume** (`postgres_data`)
   - Stores database files
   - Persists across container restarts
   - Prevents data loss

2. **Notification Logs Volume** (`notification_logs`)
   - Stores application logs
   - Accessible from host for debugging
   - Survives container recreation

### Volume Benefits
- **Data Persistence**: Data survives container removal
- **Performance**: Better I/O performance than bind mounts
- **Backup**: Easy to backup and restore
- **Isolation**: Data is managed by Docker

## Environment Variables

The project uses environment variables for configuration:

- `DB_NAME`: PostgreSQL database name (default: `smartcampus`)
- `DB_USER`: PostgreSQL username (default: `postgres`)
- `DB_PASSWORD`: PostgreSQL password (default: `postgres`)
- `REACT_APP_API_GATEWAY_URL`: Frontend API Gateway URL

Create a `.env` file in the root directory to override defaults:
```env
DB_NAME=smartcampus
DB_USER=postgres
DB_PASSWORD=your_secure_password
```

## Getting Started

### Prerequisites
- Docker Engine 20.10+
- Docker Compose 2.0+

### Environment Configuration

The project uses a `.env` file for centralized configuration management. Docker Compose automatically loads this file.

**Environment Variables in `.env`:**

```bash
# Database Configuration
DB_NAME=smartcampus          # PostgreSQL database name
DB_USER=postgres             # Database user
DB_PASSWORD=postgres         # Database password (change in production!)
DB_HOST=postgres             # Database host (Docker service name)
DB_PORT=5432                 # Database port

# Service Ports (Exposed to host)
FRONTEND_PORT=3000           # Frontend application port
API_GATEWAY_PORT=8080        # API Gateway port
POSTGRES_PORT=5432           # PostgreSQL port

# Service URLs (Internal Docker Network)
STUDENT_SERVICE_URL=http://student-service:8081
COURSE_SERVICE_URL=http://course-service:8082
NOTIFICATION_SERVICE_URL=http://notification-service:8083

# Frontend Configuration
REACT_APP_API_GATEWAY_URL=http://localhost:8080

# Application Configuration
LOG_LEVEL=INFO               # Application log level
JAVA_OPTS=-Xmx512m -Xms256m  # JVM memory settings
NOTIFICATION_LOG_PATH=/app/logs/notifications.log
```

**To customize the configuration:**
1. Edit the `.env` file with your desired values
2. Restart services: `docker compose down && docker compose up -d`

### Build and Run

1. **Clone/Navigate to the project directory**
   ```bash
   cd dockerization
   ```

2. **Verify the `.env` file exists**
   ```bash
   cat .env
   ```

3. **Build and start all services**
   ```bash
   docker compose up --build
   ```

4. **Access the application**
   - Frontend: http://localhost:3000
   - API Gateway: http://localhost:8080
   - PostgreSQL: localhost:5432

### Useful Commands

**Start services in detached mode:**
```bash
docker compose up -d --build
```

**View logs:**
```bash
docker compose logs -f [service-name]
```

**Stop all services:**
```bash
docker compose down
```

**Stop and remove volumes:**
```bash
docker compose down -v
```

**Rebuild a specific service:**
```bash
docker compose build [service-name]
docker compose up -d [service-name]
```

**Check service health:**
```bash
docker compose ps
```

## Service Dependencies

The startup order is managed by `depends_on` with health conditions:

```
PostgreSQL (must be healthy)
  ↓
Student Service (waits for PostgreSQL)
  ↓
Course Service (waits for PostgreSQL + Student Service)
  ↓
Notification Service (starts independently)
  ↓
API Gateway (waits for Student + Course + Notification)
  ↓
Frontend (waits for API Gateway)
```

## API Endpoints

### Student Service (via API Gateway)
- `GET /api/students` - Get all students
- `GET /api/students/{id}` - Get student by ID
- `POST /api/students` - Create student
- `PUT /api/students/{id}` - Update student
- `DELETE /api/students/{id}` - Delete student

### Course Service (via API Gateway)
- `GET /api/courses` - Get all courses
- `GET /api/courses/{id}` - Get course by ID
- `POST /api/courses` - Create course
- `PUT /api/courses/{id}` - Update course
- `DELETE /api/courses/{id}` - Delete course
- `POST /api/courses/{courseId}/enroll/{studentId}` - Enroll student

### Health Endpoints
- `GET /actuator/health` - Service health status (all services)

## Testing the Application

1. **Create a student:**
   ```bash
   curl -X POST http://localhost:8080/api/students \
     -H "Content-Type: application/json" \
     -d '{"name":"John Doe","email":"john@example.com"}'
   ```

2. **Create a course:**
   ```bash
   curl -X POST http://localhost:8080/api/courses \
     -H "Content-Type: application/json" \
     -d '{"name":"Introduction to Computer Science","description":"CS101"}'
   ```

3. **Enroll student in course:**
   ```bash
   curl -X POST http://localhost:8080/api/courses/1/enroll/1
   ```

4. **View notification logs:**
   ```bash
   docker compose exec notification-service cat /app/logs/notifications.log
   ```

## Project Structure

```
dockerization/
├── docker-compose.yml          # Orchestration configuration
├── README.md                   # This file
├── frontend/                   # React frontend
│   ├── Dockerfile
│   ├── package.json
│   ├── src/
│   └── public/
├── api-gateway/                # API Gateway service
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/
├── student-service/            # Student management service
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/
├── course-service/             # Course management service
│   ├── Dockerfile
│   ├── pom.xml
│   └── src/
└── notification-service/       # Notification service
    ├── Dockerfile
    ├── pom.xml
    └── src/
```

## Best Practices Implemented

1. **Multi-stage builds** for smaller, secure images
2. **Health checks** for reliable service dependencies
3. **Named volumes** for data persistence
4. **Service discovery** using Docker DNS
5. **Non-root users** in containers
6. **Environment variables** for configuration
7. **Separate networks** for service isolation
8. **Graceful shutdown** with restart policies
9. **Comprehensive logging** for debugging
10. **Test stages** in Dockerfiles

## Troubleshooting

### Services not starting
- Check logs: `docker compose logs [service-name]`
- Verify health checks: `docker compose ps`
- Ensure dependencies are healthy before dependent services start

### Database connection issues
- Verify PostgreSQL is healthy: `docker compose ps postgres`
- Check environment variables match database credentials
- Ensure service waits for database health check

### Frontend can't connect to API
- Verify API Gateway is running: `docker compose ps api-gateway`
- Check API Gateway health: `curl http://localhost:8080/actuator/health`
- Ensure `REACT_APP_API_GATEWAY_URL` is correctly set

### Port conflicts
- Change port mappings in `docker-compose.yml` if ports are already in use
- Update frontend API URL if API Gateway port changes

## License

This project is created for educational and demonstration purposes.
