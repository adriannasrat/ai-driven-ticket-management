# Bygger Angular-appen och API:t och lägger dem i en enda container.
# API:t serverar Angular-filerna, så bara en tjänst behöver driftsättas.

FROM node:24-alpine AS web
WORKDIR /src
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npx ng build

FROM mcr.microsoft.com/dotnet/sdk:10.0 AS api
WORKDIR /src
COPY backend/Tickets.Api/Tickets.Api.csproj Tickets.Api/
RUN dotnet restore Tickets.Api/Tickets.Api.csproj
COPY backend/Tickets.Api/ Tickets.Api/
RUN dotnet publish Tickets.Api/Tickets.Api.csproj -c Release -o /app

FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=api /app ./
COPY --from=web /src/dist/ai-driven-ticket-management/browser ./wwwroot
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
USER app
ENTRYPOINT ["dotnet", "Tickets.Api.dll"]
