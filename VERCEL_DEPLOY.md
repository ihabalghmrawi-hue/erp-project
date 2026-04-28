# Vercel Deploy (ERP + SaaS Admin)

This repository contains two separate Vercel projects:
- `nexus-erp` (ERP + company SaaS app)
- `saas-admin` (super admin dashboard)

## 1) Create Project #1 (ERP)
- Vercel -> Add New Project -> select this repo
- Root Directory: `nexus-erp`
- Framework: `Next.js`

Set these Environment Variables for **Production + Preview**:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `JWT_SECRET`
- `JWT_REFRESH_SECRET`
- `JWT_EXPIRES_IN=15m`
- `JWT_REFRESH_EXPIRES_IN=7d`
- `NEXT_PUBLIC_APP_URL=https://<your-erp-domain>`
- `SMTP_HOST` (optional)
- `SMTP_PORT` (optional)
- `SMTP_USER` (optional)
- `SMTP_PASS` (optional)
- `SMTP_FROM` (optional)

Deploy.

## 2) Create Project #2 (SaaS Admin)
- Vercel -> Add New Project -> select same repo
- Root Directory: `saas-admin`
- Framework: `Next.js`

Set these Environment Variables for **Production + Preview**:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ADMIN_JWT_SECRET`
- `INITIAL_ADMIN_EMAIL`
- `INITIAL_ADMIN_PASSWORD`
- `INITIAL_ADMIN_NAME`
- `SETUP_SECRET`

Deploy.

## 3) Domains
- ERP project domain: `erp.yourdomain.com`
- Admin project domain: `admin.yourdomain.com`

After setting ERP domain, update:
- `NEXT_PUBLIC_APP_URL` in ERP project to the final URL
- then redeploy ERP

## 4) Verify
- ERP opens at `/` and company login/register works
- Admin opens at `/login` and admin auth works
- Company created from admin appears in ERP

