# Local Docker Run (ERP + SaaS Admin)

## Prerequisite
- Docker Desktop running.

## Start
```powershell
cd D:\ERP
docker compose -f docker-compose.local.yml up -d --build
```

## Open
- ERP + SaaS app: `http://localhost:3000`
- SaaS Admin panel: `http://localhost:3001/login`

## Check status
```powershell
docker compose -f docker-compose.local.yml ps
docker logs nexus-erp-local --tail 100
docker logs saas-admin-local --tail 100
```

## Stop
```powershell
docker compose -f docker-compose.local.yml down
```
