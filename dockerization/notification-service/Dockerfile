FROM maven:3.9-eclipse-temurin-17 AS build

WORKDIR /app

COPY pom.xml .
RUN mvn dependency:go-offline -B

COPY src ./src

RUN mvn clean package -DskipTests

FROM maven:3.9-eclipse-temurin-17 AS test

WORKDIR /app

COPY --from=build /app/pom.xml .
COPY --from=build /app/src ./src
COPY --from=build /app/target/classes ./target/classes
COPY --from=build /app/target/test-classes ./target/test-classes

RUN mvn test

FROM eclipse-temurin:17-jre-alpine

WORKDIR /app

RUN mkdir -p /app/logs

COPY --from=build /app/target/*.jar app.jar

RUN addgroup -S spring && adduser -S spring -G spring && \
    chown -R spring:spring /app/logs && \
    chmod 755 /app/logs

USER spring:spring

EXPOSE 8083

HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8083/actuator/health || exit 1

ENTRYPOINT ["java", "-jar", "app.jar"]
