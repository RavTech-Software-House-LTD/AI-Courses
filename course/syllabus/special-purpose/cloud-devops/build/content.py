# -*- coding: utf-8 -*-
"""All content for the Cloud & DevOps Engineering print syllabus.

This is the only file to edit for wording. `build.py` renders it.

Modules 3-10 are translated and expanded from the Hebrew reference syllabus
(read-only, never modified):
  .../metivta-cloud-devops-course/task-api/docs/syllabus.html
Modules 1-2 (AI) and module 9 (Kubernetes) are new.
"""

MODULE_HOURS = 16
COURSE   = 'Cloud &amp; DevOps Engineering'
TAGLINE  = 'AI-Assisted · AWS · Docker · Kubernetes · CI/CD · Observability'
SUBTITLE = ('A beginner’s course — from your first terminal command to a monitored '
            'service running in the cloud')

# ---------------------------------------------------------------- lifecycle
# (phase label, css class, modules, one-line description)
PHASES = [
 ('AI-Assisted Engineering','p-ai','Modules 1–2',
  'Claude Code as a daily tool: read an unfamiliar repo, generate config, verify before you trust it.'),
 ('Code','p-code','Module 3',
  'HTTP, the terminal, Linux and Git — the ground everything else stands on.'),
 ('Build &amp; Test','p-build','Module 4',
  'Continuous integration: every push builds the JAR and runs the tests.'),
 ('Package','p-pack','Module 5',
  'Docker — one image that runs the same on every machine.'),
 ('Deploy','p-deploy','Modules 6–8',
  'AWS core services, data and events, then infrastructure as code and automated delivery.'),
 ('Orchestrate','p-orch','Module 9',
  'Kubernetes and EKS — running containers declaratively, at scale.'),
 ('Observe','p-obs','Module 10',
  'Logs, metrics and traces across the whole chain, closing with the capstone.'),
]

# ---------------------------------------------------------------- curriculum
MODULES = [
{'num':1,'phase':'AI Foundations','pc':'p-ai',
 'title':'AI Coding Agents &amp; Claude Code Fundamentals',
 'topics':[
  'What makes something an agent — a loop, not a chat box',
  'Claude Code, Copilot, Cursor, ChatGPT — where they differ',
  'Installing Claude Code — <code>claude</code>, <code>/help</code>, <code>claude doctor</code>',
  'Explain-first — making an unfamiliar repo explain itself',
  'Why you must be able to read what the agent wrote',
  'Prompt anatomy — context, task, constraints, output shape',
  'Vague vs. engineered — the same request written twice',
  'Plan Mode — read-only exploration before a file is touched',
  'Permission prompts — what the agent is allowed to change',
  'Reading the diff before you accept it',
  '<code>/init</code> and <code>CLAUDE.md</code> — the project constitution',
  'The context ceiling — why the agent forgets your repo',
  'Hallucination on ground you know — the method that does not exist',
  'Git as the undo button — <code>git diff</code>, <code>git checkout</code>',
 ],
 'ai':'the agent reads Java — the one language you can already judge it on'},

{'num':2,'phase':'AI Foundations','pc':'p-ai',
 'title':'AI for the DevOps Stack — Generating &amp; Verifying',
 'topics':[
  'Asking for an artifact, not a paragraph',
  'Grounding the agent — Java version, port, region, account',
  'Reading a generated workflow YAML — jobs, steps, runners',
  'Reading a generated <code>Dockerfile</code> line by line',
  'Reading a generated Terraform resource block',
  'Reading a generated Kubernetes manifest',
  'The cheap check — <code>lint</code>, <code>validate</code>, <code>--dry-run</code>',
  'Making the agent cite the documentation it used',
  'Hallucinated Terraform resources and AWS APIs',
  '<code>"Action": "*"</code> — the over-permissive generated policy',
  'Least privilege as a prompt constraint',
  'Code that bills — the instance size the agent picked for you',
  'Destructive commands you never allowlist',
  'Secrets that must never enter a prompt or a repository',
  '<code>CLAUDE.md</code> for infrastructure conventions — region, tags, naming',
 ],
 'ai':'prompt → read → validate → correct, the loop used in every module after this'},

{'num':3,'phase':'Code','pc':'p-code',
 'title':'Foundations: HTTP, Terminal, Linux &amp; Git',
 'topics':[
  'Why DevOps — the “works on my machine” problem',
  'Client and server — what a server actually is',
  'HTTP from scratch — request, response, ports, <code>localhost</code>',
  'Methods: <code>GET</code>, <code>POST</code>, <code>PUT</code>, <code>DELETE</code>',
  'Status codes — 2xx, 4xx, 5xx and what they tell you',
  'JSON as the wire format',
  '<code>curl</code> — talking to a server without a browser',
  'The terminal — navigating, files, wildcards',
  'Linux essentials — permissions, users, <code>chmod</code>',
  'Environment variables and the <code>PATH</code>',
  'Git — repositories, commits and history',
  '<code>clone</code>, <code>commit</code>, <code>push</code> and the starter repo',
  'What “the cloud” is — IaaS, PaaS, SaaS, regions and zones',
  'A tour of the Tasks API — <code>HttpServer</code>, handlers, storage',
 ],
 'ai':'have the agent explain HTTP, <code>curl</code> output and every Linux command'},

{'num':4,'phase':'Build &amp; Test','pc':'p-build',
 'title':'Continuous Integration with GitHub Actions',
 'topics':[
  'Branches — working without breaking <code>main</code>',
  'Pull Requests and code review',
  'What CI/CD is, and why you automate from day one',
  'Maven — building the Tasks API into a JAR',
  'Unit tests — the safety net CI runs for you',
  'Linting and code style as a gate',
  'YAML — the syntax every tool ahead uses',
  'Actions anatomy — workflows, events, jobs, steps',
  'Runners — where your build actually executes',
  '<code>.github/workflows/ci.yml</code> — the first pipeline',
  'Caching dependencies for a faster build',
  'Repository secrets, and what must never be committed',
  'Status checks and branch protection',
  'Reading a red build and fixing it',
 ],
 'ai':'author <code>ci.yml</code> with the agent, then debug the red build together'},

{'num':5,'phase':'Package','pc':'p-pack',
 'title':'Containerization with Docker',
 'topics':[
  'The packaging problem — dependencies, versions, environments',
  'Containers vs. virtual machines',
  'Docker architecture — client, daemon, registry',
  'Images vs. containers',
  'Layers and the build cache',
  '<code>Dockerfile</code> — <code>FROM</code>, <code>COPY</code>, <code>RUN</code>',
  '<code>EXPOSE</code>, <code>CMD</code> and <code>ENTRYPOINT</code>',
  '<code>.dockerignore</code> and the build context',
  'Running with <code>-p</code> and <code>-e</code>',
  '<code>docker ps</code>, <code>docker logs</code>, <code>docker exec</code>',
  'Volumes and data that outlives a container',
  '<code>docker-compose</code> — several services, one command',
  'Docker Hub — pushing and pulling images',
  'Extending the CI pipeline to build the image',
 ],
 'ai':'make the agent explain each <code>Dockerfile</code> layer and the build cache'},

{'num':6,'phase':'Deploy','pc':'p-deploy',
 'title':'AWS Core: IAM, Cost, EC2 &amp; Lambda',
 'topics':[
  'The AWS console — a guided tour',
  'The AWS Free Plan and the credit model',
  'Budgets, billing alarms, tagging and cost hygiene',
  'IAM — users, groups, roles and policies',
  'Access keys vs. roles',
  'Least privilege in practice',
  'Reading an IAM policy document',
  'AWS CLI v2 — configuring and calling AWS',
  'EC2 — a virtual machine you rent by the hour',
  'Security Groups — the firewall around an instance',
  'Connecting over SSH and running the Tasks API',
  'Lambda — serverless compute',
  'Event-driven execution and per-use pricing',
  'EC2 vs. Lambda — choosing between them',
 ],
 'ai':'review every generated IAM policy; price the instance before you launch it'},

{'num':7,'phase':'Deploy','pc':'p-deploy',
 'title':'Data &amp; Events: S3, DynamoDB, SQS/SNS &amp; LocalStack',
 'topics':[
  'Where state lives once the container is disposable',
  'S3 — buckets, objects and keys',
  'Relational vs. NoSQL',
  'RDS — a managed relational database',
  'DynamoDB — tables, items and partition keys',
  'The AWS SDK for Java — calling AWS from code',
  'Networking — VPC, subnets, Security Groups',
  'SQS — queues and decoupling',
  'Visibility timeouts, retries and dead-letter queues',
  'SNS — publish/subscribe and fan-out',
  'Event-driven architecture: <code>API → SQS → Lambda → SNS</code>',
  'Idempotency — handling the same message twice',
  'LocalStack — AWS on your laptop, at no cost',
  'Running the whole event chain locally',
 ],
 'ai':'verify the AWS SDK calls the agent claims exist against the real docs'},

{'num':8,'phase':'Deploy','pc':'p-deploy',
 'title':'Infrastructure as Code &amp; Continuous Delivery',
 'topics':[
  'Multi-stage builds — build with Maven, ship a slim JRE',
  'Amazon ECR — a private registry: <code>login</code>, <code>tag</code>, <code>push</code>',
  'Infrastructure as Code — replacing console clicks',
  'Terraform — providers, resources and variables',
  '<code>init</code>, <code>plan</code>, <code>apply</code>, <code>destroy</code>',
  'Reading a <code>terraform plan</code> before you apply it',
  'Terraform state, and why losing it hurts',
  'Provisioning ECR, EC2 and a Security Group as code',
  'CD concepts — environments, promotion, approvals',
  'GitHub OIDC ↔ IAM Role — deploying without long-lived keys',
  'The pipeline: build → push → <code>terraform apply</code> → deploy',
  'Smoke tests after every deployment',
  'Rollback — what to do when a deploy goes wrong',
  '<code>terraform destroy</code> and end-of-module cleanup',
 ],
 'ai':'read <code>terraform plan</code> with the agent before you ever type <code>apply</code>'},

{'num':9,'phase':'Orchestrate','pc':'p-orch',
 'title':'Kubernetes &amp; Amazon EKS',
 'topics':[
  'Why orchestration — beyond one container on one box',
  'Cluster anatomy — control plane, nodes, desired state',
  '<code>kubectl</code> — your interface to the cluster',
  'Pods — the smallest deployable unit',
  'Deployments, ReplicaSets and Services',
  'Ingress and routing traffic into the cluster',
  'ConfigMaps — configuration outside the image',
  'Liveness and readiness probes',
  'Resource requests and limits',
  'Horizontal Pod Autoscaling',
  'Writing manifests and validating with <code>--dry-run</code>',
  'Helm — charts, values and releases',
  'Amazon EKS — a managed control plane',
  'Deploying the Tasks API to EKS from ECR',
  'GitOps — ArgoCD and Flux',
 ],
 'ai':'generate manifests, then validate with <code>kubectl --dry-run=client</code>'},

{'num':10,'phase':'Observe','pc':'p-obs',
 'title':'Observability: Logs, Metrics, Traces + Capstone',
 'topics':[
  'Why observability — debugging what you cannot attach to',
  'Monitoring vs. observability',
  'The three pillars: logs, metrics, traces',
  'Structured logging in JSON',
  'CloudWatch Logs — log groups and streams',
  'Querying with Logs Insights',
  'Metrics — counters, gauges and percentiles',
  'Dashboards and alarms that page someone',
  'Distributed tracing and spans',
  'OpenTelemetry auto-instrumentation (<code>-javaagent</code>)',
  'AWS X-Ray — reading a trace',
  'Following one request across <code>API → SQS → Lambda</code>',
  'Capstone — push to production and watch it end to end',
  'Cleanup checklist and cost hygiene',
 ],
 'ai':'let the agent write the Logs Insights queries and walk you through the trace'},
]

# ---------------------------------------------------------------- front matter
INTRO = [
 '<b>This course takes you from “I can write Java” to “my service runs in the cloud, and I '
 'can prove it works.”</b> It assumes no web, cloud, Linux, networking or DevOps background — '
 'all of it is built from zero — and follows the path code takes in reality: written, built '
 'and tested, packaged, deployed, orchestrated, observed.',

 'Everything is built on <b>one project</b>: a small Tasks API in deliberately plain Java — no '
 'framework, so attention stays on the cloud and DevOps around it. It grows module by module — '
 'run locally, built by CI, containerised, deployed to AWS from infrastructure code, '
 'orchestrated on Kubernetes, then instrumented end to end.',

 '<b>The first two modules teach AI tooling, and they are not a detour.</b> Claude Code is '
 'introduced as a daily instrument and used in every module that follows — to explain code you '
 'have never seen, to draft the YAML, Dockerfiles, Terraform and manifests you are about to '
 'learn, and above all to be checked.',

 '<b>Judgement is taught as seriously as generation.</b> A beginner who cannot read what an '
 'agent produced is not faster, only less safe — an over-permissive IAM policy or an invented '
 'Terraform resource costs real money. The AI modules drill one loop: prompt, read, validate, '
 'correct.',
]

MODULE_BUILD = ('<b>How each module is built —</b> a <b>theory</b> block introducing the concepts and '
 'the failure modes; a <b>live demo</b> applying it to the shared Tasks API; a <b>guided lab</b> '
 'worked through together, then an <b>independent lab</b> on your own copy; and <b>homework</b> that '
 'builds on the module. Every module ends with something running that did not run before.')

TOOLKIT = [
 ('Claude Code','The AI agent used throughout, driven from the terminal.','1'),
 ('Java 17 + Maven','The language you know, and the build tool CI runs for you.','3'),
 ('Git &amp; GitHub','Version control, Pull Requests, review, branch protection.','3'),
 ('GitHub Actions','The CI/CD engine: build, test, push, deploy.','4'),
 ('Docker &amp; Compose','Packaging the service into an image that runs anywhere.','5'),
 ('AWS','IAM, EC2, Lambda, S3, DynamoDB, SQS/SNS, ECR, CloudWatch.','6'),
 ('LocalStack','AWS emulated locally, so practice is free.','7'),
 ('Terraform','Infrastructure as code — the environment, reproducible.','8'),
 ('Kubernetes','<code>kubectl</code>, manifests, Helm and Amazon EKS.','9'),
 ('OpenTelemetry','Auto-instrumented traces into X-Ray, plus dashboards.','10'),
]

FIT = [
 'You finished ~3 months of Java and want to know what happens next',
 'You write classes and loops, and have never opened a terminal',
 'You want to use AI tools properly, not paste from a chat box',
 'You are aiming at a first junior developer or DevOps role',
 'You learn by building one real thing, not ten exercises',
]
NOTFIT = [
 'You have not programmed before — Java is assumed throughout',
 'You already run production infrastructure; this starts from zero',
 'You want a certification cram course; this is hands-on',
 'You cannot install software or open a cloud account',
]

DELIV = [
 ('01','A service you built, running in the cloud',
  'The Tasks API taken end to end: built and tested by CI on every push, packaged as a Docker image, '
  'deployed to AWS from Terraform, orchestrated on Kubernetes, and instrumented with logs, metrics '
  'and traces you can read — demonstrated live in the final module.'),
 ('02','A repository you can show an employer',
  'The repo itself as evidence. <b>Pipeline</b>: <code>ci.yml</code> and the deploy workflow. '
  '<b>Packaging</b>: a multi-stage <code>Dockerfile</code>. <b>Infrastructure</b>: Terraform and '
  'Kubernetes manifests. <b>Observability</b>: dashboards and alarms. <b>AI practice</b>: a '
  '<code>CLAUDE.md</code> and a log of where you caught the agent being wrong.'),
]

COST_NOTE = ('<b>A note on cloud cost —</b> AWS accounts opened since July 2025 use the Free Plan: up to $200 of '
 'credit for six months, plus 30+ always-free services. Budgets and billing alarms are set up in module 6 '
 'before anything launches, LocalStack replaces the metered services for practice, and every module ends '
 'with <code>terraform destroy</code>.')
