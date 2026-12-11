## Phase 1 : Initialize
- [x] clean up project structure(refer structure.md)
```
- The API routes become very thin.
Everything goes into services.
Example
POST /api/github/webhook
↓
verify signature
↓
githubWebhookService.handle()
↓
done
instead of writing 500 lines inside route.ts.
```
- [x] prisma client : src/lib/prisma.ts
- [x] env variables

## Phase 2 : Authentication
- [ ] install next-auth (github provider)
- [ ] flow : 
```
sign in -> github OAuth -> callback -> save/update user -> redirect dashboard
```
- [ ] At this point the User table starts getting populated.

## Phase 3 : Repository Connection
- [ ] steps : 
```
after login -> dashboard should say "Connect Repository" -> click -> call github API GET /user/repos -> show repo1, repo2... -> user selects repo -> now create repo row in db -> we now have officially connected repo
```

## Phase 4 : Github webhooks 
- [ ] create 
` /api/github/webhook ` save payload into WebhookEvent table. 
- example : 
```
push
workflow_run
workflow_job
deployment_status
``` store everything(later we parse it)
- at this point, db becomes something like : `WebhookEvent -> payload -> timestamp`
```

## Phase 5 : Event Processor : 
- [ ] `services/github/webhook.ts` , something like : 
```
handlePush()

handleWorkflow()

handleDeployment()

handleWorkflowJob()
```
Every webhook
↓
appropriate handler
Example
workflow_run
↓
update WorkflowRun
↓
update Deployment

## Phase 6 : Dashboard / UI
Now build UI.
No AI.
No SigNoz.
Just database.
Repository page
omen-deploy
Deployments
Commits
Workflow Runs
Everything comes from Prisma.
This alone will already feel like a product.

## Phase 7 : Telemetry (Signoz)
NOW integrate OpenTelemetry.
This is much easier now because you already have GitHub events.
Whenever
workflow started
create span.
Whenever
workflow completed
end span.
Whenever
deployment failed
record log.
Whenever
deployment duration
record metric.
That's literally it.

## Phase 8 : AI 
LAST.
Never before.
When deployment
FAILED
collect
commit
workflow
job
logs
duration
↓
Groq
↓
AIReport table
↓
show markdown
Done.