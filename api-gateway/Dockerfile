# Stage 1: Build stage - Compile Java with Maven
FROM maven:3.9-eclipse-temurin-17 AS build

WORKDIR /app

# Copy pom.xml and download dependencies
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Copy source code
COPY src ./src

# Build the application
RUN mvn clean package -DskipTests

# Stage 2: Test stage - Run unit tests
FROM maven:3.9-eclipse-temurin-17 AS test

WORKDIR /app

# Copy pom.xml and source from build stage
COPY --from=build /app/pom.xml .
COPY --from=build /app/src ./src
COPY --from=build /app/target/classes ./target/classes
COPY --from=build /app/target/test-classes ./target/test-classes

# Run tests
RUN mvn test

# Stage 3: Run stage - Lightweight JRE image
FROM eclipse-temurin:17-jre-alpine

WORKDIR /app

# Copy the JAR from build stage
COPY --from=build /app/target/*.jar app.jar

# Create non-root user
RUN addgroup -S spring && adduser -S spring -G spring
USER spring:spring

# Expose port
EXPOSE 8080

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8080/actuator/health || exit 1

# Run the application
ENTRYPOINT ["java", "-jar", "app.jar"]
