                    USER
                      │
                      ▼
             Login with GitHub
                      │
                      ▼
            Select Repository
                      │
                      ▼
         Monocular stores repository
               in PostgreSQL
                      │
────────────────────────────────────────────

User pushes code

                      │
                      ▼
                 GitHub Events
      (push, workflow, jobs, deployment)
                      │
          Webhooks sent to Monocular
                      │
          ┌───────────┴───────────┐
          │                       │
          ▼                       ▼
   Save app data             Create telemetry
(PostgreSQL via Prisma)      (OpenTelemetry SDK)
          │                       │
          │                       ▼
          │               SigNoz Collector
          │                       │
          │                       ▼
          │                    SigNoz
          │
          ▼
Deployment fails?
          │
          ▼
Collect commit + changed files +
workflow status + error details
          │
          ▼
        Groq API
          │
          ▼
Generate RCA summary
          │
          ▼
Store AI summary in DB
          │
          ▼
User opens deployment page
          │
          ├── Reads deployment + AI summary from PostgreSQL
          └── Opens trace/logs in SigNoz if deeper investigation is needed