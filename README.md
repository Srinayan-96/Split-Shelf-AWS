# 🛒 Split Shelf (AWS Cloud-Native)

[![AWS Deployment](https://img.shields.io/badge/AWS-us--east--1-FF9900?logo=amazon-aws&logoColor=white)](https://aws.amazon.com/)
[![Docker Swarm](https://img.shields.io/badge/Orchestration-Docker_Swarm_v27-2496ED?logo=docker&logoColor=white)](https://docs.docker.com/engine/swarm/)
[![Jenkins CI/CD](https://img.shields.io/badge/CI%2FCD-Jenkins_Pipeline-D24939?logo=jenkins&logoColor=white)](https://www.jenkins.io/)
[![Frontend](https://img.shields.io/badge/Frontend-React_18_%7C_Vite-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Backend](https://img.shields.io/badge/Backend-Express_5_%7C_Node_20-000000?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Database](https://img.shields.io/badge/Database-MongoDB_%7C_Mongoose-47A248?logo=mongodb&logoColor=white)](https://www.mongodb.com/)
[![Reverse Proxy](https://img.shields.io/badge/Ingress-Nginx_Alpine-009639?logo=nginx&logoColor=white)](https://nginx.org/)
[![Observability](https://img.shields.io/badge/Observability-Amazon_CloudWatch-FF4F8B?logo=amazon-cloudwatch&logoColor=white)](https://aws.amazon.com/cloudwatch/)

> **A full-stack, distributed communal household inventory and restock management platform deployed on Amazon Web Services (AWS) using Docker Swarm cluster orchestration, an automated Jenkins CI/CD pipeline, and a single-port Nginx reverse proxy architecture.**

---

## 📑 Table of Contents
- [Executive Overview](#-executive-overview)
- [Live Deployment & Architecture Reports](#-live-deployment--architecture-reports)
- [End-to-End Cloud Architecture](#-end-to-end-cloud-architecture)
- [Core Algorithmic Innovations](#-core-algorithmic-innovations)
- [Infrastructure & DevOps Breakdown](#-infrastructure--devops-breakdown)
  - [Dual-EC2 Instance Provisioning](#dual-ec2-instance-provisioning)
  - [Docker Swarm Cluster & Overlay Network](#docker-swarm-cluster--overlay-network)
  - [Automated Jenkins CI/CD Pipeline](#automated-jenkins-cicd-pipeline)
  - [Nginx Single-Port Ingress Reverse Proxy](#nginx-single-port-ingress-reverse-proxy)
  - [Amazon CloudWatch Observability & Alarms](#amazon-cloudwatch-observability--alarms)
- [Production Visual Walkthrough](#-production-visual-walkthrough)
- [Project Directory Layout](#-project-directory-layout)
- [REST API Specification](#-rest-api-specification)
- [Getting Started & Local Development](#-getting-started--local-development)
- [Production AWS Deployment Runbook](#-production-aws-deployment-runbook)
- [Useful Operations & Troubleshooting Commands](#-useful-operations--troubleshooting-commands)
- [License](#-license)

---

## 🌟 Executive Overview

In shared apartments and co-living spaces, roommates constantly grapple with the **"Tragedy of the Communal Commons"**:
- *"Who finished the dish soap/milk?"*
- *"Whose turn is it to buy detergent?"*
- *"Did someone already buy eggs today?"*
- *"How much did each flatmate spend on supplies this month?"*

**Split Shelf** transforms chaotic, informal restocking into a deterministic, algorithmic, and transparent cloud platform. It tracks communal supplies, automatically rotates purchasing obligations, forecasts depletion dates using time-decayed exponential weighting, eliminates duplicate submissions via cryptographic idempotency keys, and provides an auditable expense history—all accessible live on AWS.

---

## 🚀 Live Deployment & Architecture Reports

- **🌐 Live Production URL**: [`http://13.222.128.171`](http://13.222.128.171) *(Swarm Ingress Node)*
- **⚙️ Jenkins CI/CD Master**: [`http://52.204.218.89:8080`](http://52.204.218.89:8080) *(Automated Webhook Orchestrator)*
- **📘 Comprehensive 50–60 Page Word Document**: [Download DOCX (3.59 MB)](./SplitShelf_AWS_Architecture_Report.docx)
- **📕 Comprehensive 50–60 Page PDF Report**: [Download PDF (5.05 MB)](./SplitShelf_AWS_Architecture_Report.pdf)
- **📦 Full Documentation & Screenshots Package**: [Download ZIP (12.4 MB)](./SplitShelf_Documentation_and_Architecture_Report.zip)
- **📄 Interactive HTML Architecture Monograph**: [View HTML Report](./SPLITSHELF_ENGINEERING_REPORT.html)
- **📝 Raw Markdown Specification**: [Read Spec Markdown](./SPLITSHELF_ENGINEERING_ARCHITECTURE_AND_DEVOPS_REPORT.md)

---

## 🏗️ End-to-End Cloud Architecture

The production environment isolates build compilation workloads from live container execution using a **Dual-EC2 architecture** in AWS `us-east-1` within VPC `vpc-013d8c22c643e92e0`:

```mermaid
flowchart TD
    subgraph Userspace ["Clients & Source Control"]
        Dev["Developer Workstation\n(Git Commit & Push)"]
        Browser["Roommates & End-Users\n(Desktop & Mobile Web)"]
        GitHub["GitHub Repository\n(Srinayan-96/Split-Shelf-AWS)"]
    end

    subgraph AWS ["Amazon Web Services (AWS) — us-east-1"]
        subgraph VPC ["VPC: vpc-013d8c22c643e92e0 (Subnet: subnet-09653f1e8f51b7979)"]
            
            subgraph JenkinsNode ["EC2: splitshelf-jenkins (t3.small)\nPublic: 52.204.218.89 | Private: 172.31.23.195"]
                JenkinsDaemon["Jenkins Service (Java 21 LTS)\nPort 8080"]
                DockerBuild["Docker Build Engine"]
                AWSCLI["AWS CLI v2\n(Dynamic EC2 Resolver)"]
            end

            subgraph SwarmNode ["EC2: splitshelf-swarm (t3.micro)\nPublic: 13.222.128.171 | Private: 172.31.22.241"]
                SwarmManager["Docker Swarm Engine (Manager)"]
                
                subgraph OverlayNet ["Docker Overlay Network: appnet (10.0.0.0/24)"]
                    NginxIngress["splitshelf_frontend (1 Replica)\nNginx:alpine (Port 80 Ingress)\n• Static SPA Host\n• Reverse Proxy to backend:5000"]
                    Backend1["splitshelf_backend.1 (Replica 1)\nNode 20 / Express 5 (Port 5000)"]
                    Backend2["splitshelf_backend.2 (Replica 2)\nNode 20 / Express 5 (Port 5000)"]
                end
            end
        end

        subgraph AWSManaged ["AWS Managed Services"]
            ECR["Amazon ECR Registry\n952312426922.dkr.ecr.us-east-1.amazonaws.com\n• splitshelf-backend\n• splitshelf-frontend"]
            S3["Amazon S3 Bucket\nsplitshelf-uploads\n(Profile Avatars / Media)"]
            CloudWatch["Amazon CloudWatch\n• Log Groups (splitshelf-backend / frontend)\n• Alarm: splitshelf-swarm-high-cpu\n• Dashboard: splitshelf-dashboard"]
        end
    end

    subgraph DatabaseTier ["Persistent Data Tier"]
        MongoDB[("MongoDB Database Cluster\n(Mongoose ODM / Atlas URI)")]
    end

    %% Pipeline flow
    Dev -->|git push origin main| GitHub
    GitHub -->|Webhook PushEvent| JenkinsDaemon
    JenkinsDaemon -->|Trigger Build Job| DockerBuild
    DockerBuild -->|Build & Tag Images| ECR
    AWSCLI -->|Query Swarm Private IP tag:Name=splitshelf-swarm| SwarmManager
    JenkinsDaemon -->|SCP docker-stack.yml & SSH Deploy| SwarmManager
    SwarmManager -->|Pull Tagged Images| ECR
    SwarmManager -->|Zero-Downtime Rolling Update| OverlayNet

    %% Traffic flow
    Browser -->|HTTP Port 80| NginxIngress
    NginxIngress -->|Static React SPA / try_files| Browser
    NginxIngress -->|Internal Reverse Proxy http://backend:5000| Backend1
    NginxIngress -->|Internal Reverse Proxy http://backend:5000| Backend2
    Backend1 -->|ODM Queries| MongoDB
    Backend2 -->|ODM Queries| MongoDB
    Backend1 -->|PutObject / GetObject| S3
    Backend2 -->|PutObject / GetObject| S3
    OverlayNet -->|awslogs Driver| CloudWatch
```

---

## 🧠 Core Algorithmic Innovations

### 1. The Fair-Turn Restock Engine (`turn.service.js`)
Guarantees purchasing equity without room for social friction:
- **State-Preserving Round-Robin**: Computes $T_{next} = M[(i + 1) \pmod k]$, where $M$ is the active member roster ordered by join date.
- **Member Departure Resilience**: If the member holding $T_{next}$ departs the flat, `resolveTurn()` intercepts the stale reference, re-verifies active membership, and falls back to calculating the next turn relative to the last verified buyer.

### 2. Time-Decayed Consumption Forecasting (`prediction.service.js`)
Predicts stock exhaustion dates rather than relying on crude arithmetic averages:
- **Noise Filtering**: Purchase intervals under 24 hours ($\Delta t < 1 \text{ day}$) are filtered out as accidental duplicates.
- **Exponential Time-Decay ($\lambda = 0.7$)**: Weights recent purchase intervals exponentially higher:
  $$w_i = (0.7)^i \quad \Longrightarrow \quad \bar{I} = \frac{\sum g_i \cdot (0.7)^i}{\sum (0.7)^i}$$
- **Predicted Depletion Date**: $T_{depletion} = t_0 + (\bar{I} \times 86,400,000 \text{ ms})$. Requires at least 2 valid intervals (3 purchases) before predicting.

### 3. Distributed Idempotency Guard (`RestockLog.js`)
- Client-generated UUIDv4 idempotency keys coupled with a compound unique partial index `{ item: 1, idempotencyKey: 1 }` prevent duplicate purchase entries caused by rapid double-taps or network retry timeouts.

### 4. Distributed Cron Job Locking (`JobLock.js`)
- Uses atomic MongoDB `findOneAndUpdate` locking with TTL expiration so that when 2 backend replicas run in Swarm, only **one** instance executes daily background reminder scans.

### 5. Integer Paise Financial Precision
- Eliminates JavaScript IEEE 754 floating-point rounding bugs ($0.1 + 0.2 \neq 0.3$) by storing all expenses in integer **paise** ($₹1.00 = 100 \text{ paise}$).

---

## ⚙️ Infrastructure & DevOps Breakdown

### Dual-EC2 Instance Provisioning

| Specification | Jenkins Build Master (`splitshelf-jenkins`) | Swarm Production Node (`splitshelf-swarm`) |
| :--- | :--- | :--- |
| **Instance ID** | `i-0345b916eb46389b8` | `i-084dd2ea8b7e47951` |
| **EC2 Type** | `t3.small` (2 vCPU, 2.0 GiB RAM) | `t3.micro` (2 vCPU, 1.0 GiB RAM) |
| **Operating System** | Ubuntu 24.04 LTS (`ami-0a951420c495183dc`) | Ubuntu 24.04 LTS (`ami-0a951420c495183dc`) |
| **Public IP** | `52.204.218.89` | `13.222.128.171` |
| **Private IP** | `172.31.23.195` | `172.31.22.241` |
| **IAM Instance Role** | `splitshelf-jenkins-role` (ECR push, EC2 describe) | `splitshelf-swarm-role` (ECR pull, CloudWatch, S3) |
| **Open Ports** | TCP `8080` (Jenkins UI), TCP `22` (Admin SSH) | TCP `80` (Public Web), TCP `22` (Private SSH) |

### Docker Swarm Cluster & Overlay Network
The production stack is defined in [`docker-stack.yml`](./docker-stack.yml):
- **Overlay Driver (`appnet`)**: Encrypted VXLAN virtual network connecting containers across host boundaries.
- **Backend Service (Replicas: 2)**: Dual Node.js Express containers providing zero-downtime redundancy. If one container terminates, Swarm automatically restarts it (`condition: on-failure`) while the secondary replica serves requests.
- **Frontend Service (Replicas: 1)**: Nginx Alpine container publishing port `80:80` to the Swarm ingress routing mesh.
- **Internal DNS Resolution**: Nginx forwards API traffic to `http://backend:5000`. Docker's embedded DNS load-balances requests across both backend replicas via virtual IP (VIP).

### Automated Jenkins CI/CD Pipeline
The declarative [`Jenkinsfile`](./Jenkinsfile) executes a 4-stage pipeline on every GitHub push:
1. **Checkout**: Retrieves source code from Git repository.
2. **Build Images**: Builds multi-stage Docker images for backend and frontend.
3. **Push to ECR**: Authenticates against Amazon ECR and pushes both immutable build-tagged (`${TAG}`) and mutable (`latest`) images.
4. **Deploy to Swarm**:
   - Dynamically discovers the Swarm manager's private IP using AWS CLI:
     ```bash
     SWARM_IP=$(aws ec2 describe-instances --region us-east-1 \
       --filters "Name=tag:Name,Values=splitshelf-swarm" "Name=instance-state-name,Values=running" \
       --query "Reservations[0].Instances[0].PrivateIpAddress" --output text)
     ```
   - Copies `docker-stack.yml` via SCP over internal AWS subnet (`172.31.0.0/16`).
   - Remotely triggers zero-downtime rolling deployment via SSH:
     ```bash
     docker stack deploy --with-registry-auth -c ~/docker-stack.yml splitshelf
     ```

### Nginx Single-Port Ingress Reverse Proxy
Configured in [`client/nginx.conf`](./client/nginx.conf):
- **SPA Fallback**: `try_files $uri $uri/ /index.html;` ensures deep routes render smoothly without 404s.
- **API Pass-Through**: Routes `/api/*` to `http://backend:5000` with WebSocket upgrade and header preservation (`X-Real-IP`, `X-Forwarded-For`, `X-Forwarded-Proto`).
- **Express Trust Proxy**: The backend defines `app.set('trust proxy', 1);` so rate limiters track the actual client IP rather than the Nginx container's IP.

### Amazon CloudWatch Observability & Alarms
- **Container Logging**: Configured with Docker's `awslogs` driver, streaming container logs directly to CloudWatch Log Groups `splitshelf-backend` and `splitshelf-frontend`.
- **CPU Threshold Alarm**: `splitshelf-swarm-high-cpu` fires if CPU utilization exceeds 70% over a 1-minute window.
- **Centralized Dashboard**: `splitshelf-dashboard` visualizes incoming log events, CPU utilization, EBS I/O, and EC2 status checks in real time.

---

## 📸 Production Visual Walkthrough

| Screen View | Description & Visual Preview |
| :--- | :--- |
| **Main Communal Shelf Dashboard** | Visual shelf board separating Urgent / Running Low items from In-Stock items, real-time KPI metrics, Fair-Turn badges, and active roommate roster.<br><br>![Main Dashboard](./screenshots/Screenshot%202026-11-23%20224916.png) |
| **"I Bought This" Restock Drawer** | Slide-over drawer with run-out prediction banner, purchase quantity, price in Rupees, notes, and historical audit tabs.<br><br>![Restock Drawer](./screenshots/Screenshot%202026-11-23%20225001.png) |
| **Household Purchase History Feed** | Paginated audit ledger (10/page) with structured columns: S.No, Date, Product Name, Quantity, Unit, Buyer, and Price.<br><br>![History Feed](./screenshots/Screenshot%202026-11-23%20225011.png) |
| **Member Spend Analytics** | Roommate drilldown showing total items bought, unique products, total spend (₹), and tabbed product filters.<br><br>![Member History](./screenshots/Screenshot%202026-11-23%20225018.png) |
| **Dark Mode Theme & List View** | Accessible dark theme with custom CSS tokens (`#0f1713` / `#16221c`) and compact list layout.<br><br>![Dark Mode](./screenshots/Screenshot%202026-11-23%20225100.png) |
| **AWS EC2 Dual-Instance Console** | Both virtual machines (`splitshelf-jenkins` and `splitshelf-swarm`) running in `us-east-1` with 3/3 checks passed.<br><br>![AWS EC2 Console](./screenshots/Screenshot%202026-11-25%20212306.png) |
| **Docker Swarm Cluster Services** | Swarm terminal verifying `splitshelf_backend` (2/2 replicas) and `splitshelf_frontend` (1/1 replica on port 80).<br><br>![Docker Swarm Services](./screenshots/Screenshot%202026-11-25%20212343.png) |
| **Jenkins Webhook Trigger Logs** | Jenkins systemd logs verifying incoming GitHub webhook push events and automated build execution.<br><br>![Jenkins Logs](./screenshots/Screenshot%202026-11-25%20212902.png) |
| **CloudWatch Operations Dashboard** | Centralized dashboard tracking container log events, dual-EC2 CPU utilization, and EBS disk metrics.<br><br>![CloudWatch Dashboard](./screenshots/Screenshot%202026-11-25%20212103.png) |
| **Amazon S3 Media Storage** | User avatar uploads stored in S3 bucket `splitshelf-uploads/avatars/` using AWS SDK v3.<br><br>![Amazon S3](./screenshots/Screenshot%202026-11-25%20214844.png) |

---

## 📁 Project Directory Layout

```text
splitshelf_aws/
├── client/                               # Frontend Single Page Application
│   ├── src/
│   │   ├── api/                          # Axios API clients with JWT interceptors
│   │   ├── components/                   # UI components, modals, sidebar, item cards, drawers
│   │   ├── context/                      # React context providers (Auth, Household, Notifications, Confirm)
│   │   ├── hooks/                        # Custom hooks (useAuth, useHousehold, useItems, etc.)
│   │   ├── pages/                        # Views (Home, History, PersonHistory, Admin, Login, Register)
│   │   ├── styles/                       # CSS design tokens & responsive themes
│   │   └── utils/                        # Formatting, unit sanitation, color hashing helpers
│   ├── Dockerfile                        # Multi-stage build (Node 20 compile -> Nginx Alpine host)
│   ├── nginx.conf                        # Ingress reverse proxy configuration
│   ├── package.json
│   └── vite.config.js
│
├── server/                               # Backend Express API Microservice
│   ├── src/
│   │   ├── config/                       # MongoDB connection & Zod environment validation
│   │   ├── controllers/                  # Express route request handlers
│   │   ├── jobs/                         # Distributed cron jobs with JobLock concurrency control
│   │   ├── middleware/                   # JWT auth, household member guard, rate limiting, error handler
│   │   ├── models/                       # Mongoose schemas (User, Household, Item, RestockLog, Notification, JobLock)
│   │   ├── routes/                       # REST API endpoint definitions
│   │   ├── services/                     # Core domain logic (turn engine, forecasting, S3 uploads)
│   │   ├── utils/                        # Error classes, async handlers, invite code generator
│   │   ├── validators/                   # Strict Zod validation schemas
│   │   ├── app.js                        # Express 5 pipeline & middleware setup
│   │   └── server.js                     # HTTP server entry point
│   ├── Dockerfile                        # Production Node.js 20 Alpine container definition
│   └── package.json
│
├── screenshots/                          # 31 production verification screenshots
├── docker-stack.yml                      # Declarative Docker Swarm service stack definition
├── Jenkinsfile                           # 4-stage automated CI/CD pipeline
├── SplitShelf_AWS_Architecture_Report.pdf # 5.05 MB formal engineering report
├── SPLITSHELF_ENGINEERING_REPORT.html    # Standalone interactive HTML report
├── SPLITSHELF_ENGINEERING_ARCHITECTURE_AND_DEVOPS_REPORT.md # Full 60-page spec markdown
└── package.json                          # Root repository package configuration
```

---

## 📡 REST API Specification

| Method | Endpoint | Protection | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Rate Limited | Register user account with hashed password |
| `POST` | `/api/auth/login` | Rate Limited | Authenticate credentials & issue JWT token |
| `GET` | `/api/auth/me` | JWT Auth | Fetch current authenticated user profile |
| `POST` | `/api/auth/avatar` | JWT Auth | Upload profile picture buffer to Amazon S3 |
| `GET` | `/api/auth/avatar/:userId` | Public | Stream user avatar image from S3 |
| `POST` | `/api/households` | JWT Auth | Create new household & assign creator as Admin |
| `POST` | `/api/households/join` | Rate Limited | Join household using 8-character invite code |
| `GET` | `/api/households/mine` | JWT Auth | Retrieve user's current household & roommate list |
| `POST` | `/api/households/:id/leave` | Member Role | Safely reassign admin role or delete household |
| `POST` | `/api/households/:id/invite-code` | Admin Role | Regenerate cryptographically secure invite code |
| `GET` | `/api/households/:id/items` | Member Role | List household items categorized by status |
| `POST` | `/api/households/:id/items` | Member Role | Add new communal product with custom unit |
| `GET` | `/api/households/:id/items/:itemId` | Member Role | Item drilldown (forecast, notes, purchase logs) |
| `POST` | `/api/households/:id/items/:itemId/low` | Member Role | Report low stock & trigger buyer notifications |
| `POST` | `/api/households/:id/items/:itemId/bought` | Member Role | Log restock, advance Fair-Turn, update forecast |
| `DELETE`| `/api/households/:id/items/:itemId` | Admin Role | Delete product & cascade delete associated logs |
| `GET` | `/api/households/:id/history` | Member Role | Paginated purchase history feed (10 records/page) |
| `GET` | `/api/households/:id/history/members/:userId` | Member Role | Individual member spend analytics & filters |
| `GET` | `/api/notifications` | JWT Auth | List unread user notifications |
| `GET` | `/api/notifications/unread-count` | JWT Auth | Polling endpoint for unread badge count |
| `POST` | `/api/notifications/:id/read` | JWT Auth | Mark single notification as read |
| `POST` | `/api/notifications/read-all` | JWT Auth | Bulk mark all notifications as read |
| `POST` | `/api/jobs/reminders` | Secret Header | Distributed cron endpoint for run-out alerts |

---

## 💻 Getting Started & Local Development

### Prerequisites
- [Node.js](https://nodejs.org/) (v20+ LTS recommended)
- [MongoDB](https://www.mongodb.com/) (Local database or MongoDB Atlas connection string)
- [Docker Desktop](https://www.docker.com/) (Optional, for containerized local execution)

### 1. Backend Setup
```bash
cd server
npm install
```
Create a `.env` file in `server/`:
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/splitshelf
JWT_SECRET=development_secret_jwt_key_2026
CLIENT_URL=http://localhost:5173
AWS_REGION=us-east-1
S3_BUCKET=splitshelf-uploads
```
Start the backend development server:
```bash
npm run dev
# Server listening on http://localhost:5000
```

### 2. Frontend Setup
```bash
cd ../client
npm install
```
Create a `.env` file in `client/`:
```env
VITE_API_URL=http://localhost:5000/api
```
Start the Vite development server:
```bash
npm run dev
# Application accessible at http://localhost:5173
```

---

## ☁️ Production AWS Deployment Runbook

### Step 1: AWS Infrastructure Provisioning
1. **ECR Repositories**:
   ```bash
   aws ecr create-repository --repository-name splitshelf-backend --region us-east-1
   aws ecr create-repository --repository-name splitshelf-frontend --region us-east-1
   ```
2. **S3 Media Bucket**:
   ```bash
   aws s3api create-bucket --bucket splitshelf-uploads --region us-east-1
   ```
3. **Launch EC2 Instances**:
   - `splitshelf-jenkins` (`t3.small`, Ubuntu 24.04, attach IAM role with ECR push & EC2 describe permissions).
   - `splitshelf-swarm` (`t3.micro`, Ubuntu 24.04, attach IAM role with ECR pull, CloudWatch, and S3 permissions).

### Step 2: Configure Jenkins Build Server
SSH into `splitshelf-jenkins` (`52.204.218.89`):
```bash
# Install Java 21 LTS & Jenkins
sudo apt-get update && sudo apt-get install -y openjdk-21-jdk curl git unzip
curl -fsSL https://pkg.jenkins.io/debian-stable/jenkins.io-2023.key | sudo tee /etc/apt/keyrings/jenkins-keyring.asc > /dev/null
echo deb [signed-by=/etc/apt/keyrings/jenkins-keyring.asc] https://pkg.jenkins.io/debian-stable binary/ | sudo tee /etc/apt/sources.list.d/jenkins.list > /dev/null
sudo apt-get update && sudo apt-get install -y jenkins

# Install Docker Engine & AWS CLI
curl -fsSL https://get.docker.com -o get-docker.sh && sudo sh get-docker.sh
sudo usermod -aG docker jenkins && sudo systemctl restart docker
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip && sudo ./aws/install

sudo systemctl enable jenkins && sudo systemctl start jenkins
```
In Jenkins Web UI (`http://52.204.218.89:8080`):
- Add Credential: Secret Text `aws-account-id` $\to$ `952312426922`.
- Add Credential: SSH Username with Private Key `swarm-manager-ssh-key` $\to$ `ubuntu` + Private Key (`splitshelf-key.pem`).
- Create Pipeline Job `splitshelf-pipeline` linked to your GitHub repository with GitHub Webhook polling enabled.

### Step 3: Configure Docker Swarm Production Node
SSH into `splitshelf-swarm` (`13.222.128.171`):
```bash
# Install Docker Engine & AWS CLI
sudo apt-get update && sudo apt-get install -y curl unzip
curl -fsSL https://get.docker.com -o get-docker.sh && sudo sh get-docker.sh
sudo usermod -aG docker ubuntu
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip && sudo ./aws/install

# Initialize Swarm Manager
sudo docker swarm init --advertise-addr 172.31.22.241

# Configure Production Secrets
cat << 'EOF' > ~/stack.env
MONGO_URI=mongodb+srv://admin:ProductionPassword@cluster.mongodb.net/splitshelf?retryWrites=true&w=majority
JWT_SECRET=super_secret_cryptographic_production_jwt_signing_key_2026
CRON_SECRET=e7b4c910384f72819a6b5c3d2e1f0a9b8c7d6e5f4a3b2c1
EOF
chmod 600 ~/stack.env
```

### Step 4: Automatic Continuous Deployment
Push any commit to `main`:
```bash
git commit -am "feat: production update"
git push origin main
```
The GitHub webhook automatically invokes the Jenkins pipeline, building images, pushing to ECR, dynamically resolving the Swarm IP, and updating the stack.

---

## 🛠️ Useful Operations & Troubleshooting Commands

```bash
# View active Swarm services
docker service ls

# Inspect running container tasks
docker stack ps splitshelf

# Tail real-time backend logs from CloudWatch or Swarm
docker service logs -f splitshelf_backend

# Scale backend replicas dynamically
docker service scale splitshelf_backend=4

# Inspect Swarm overlay network
docker network inspect appnet

# Verify Jenkins service status on build node
sudo systemctl status jenkins

# Query CloudWatch high CPU alarms via AWS CLI
aws cloudwatch describe-alarms --alarm-names splitshelf-swarm-high-cpu --region us-east-1
```

---

## 📄 License

This project is licensed under the [ISC License](./LICENSE).

---
*Built with ❤️ for conflict-free communal living and modern cloud DevOps.*
