FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /src
COPY ArtGallery.Api/ArtGallery.Api.csproj ArtGallery.Api/
RUN dotnet restore ArtGallery.Api/ArtGallery.Api.csproj
COPY ArtGallery.Api/ ArtGallery.Api/
RUN dotnet publish ArtGallery.Api/ArtGallery.Api.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:11.0
WORKDIR /app
COPY --from=build /app/publish .
ENV ASPNETCORE_URLS=http://+:10000
EXPOSE 10000
ENTRYPOINT ["dotnet", "ArtGallery.Api.dll"]