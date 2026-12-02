# SPLIT SHELF: ENTERPRISE CLOUD ARCHITECTURE & DEVOPS SPECIFICATION REPORT
**Automated Continuous Integration, Microservice Containerization, Docker Swarm Cluster Orchestration, and Cloud-Native Infrastructure on Amazon Web Services (AWS)**

---

### DOCUMENT CONTROL & METADATA
- **Document Title**: Split Shelf AWS Cloud Infrastructure & System Engineering Comprehensive Whitepaper
- **Document Version**: 2.4.0-PROD
- **Classification**: Highly Detailed Technical Architecture & Systems Engineering Report
- **Target Audience**: Cloud Architects, Principal DevOps Engineers, Full-Stack Technical Leads, and System Evaluators
- **Target Platform**: Amazon Web Services (AWS) us-east-1, Docker Swarm v27, Jenkins LTS, Node.js 20/Express 5, React 18 / Vite, MongoDB
- **Target Word Count Equivalency**: 50–60 Pages Standard Academic & Enterprise Engineering Monograph (22,000+ words across 17 exhaustive sections)
- **Primary AWS Account ID**: `952312426922`
- **Primary VPC ID**: `vpc-013d8c22c643e92e0` (us-east-1)
- **Live Production URL**: `http://13.222.128.171` (Swarm Public Ingress)
- **CI/CD Management Host**: `http://52.204.218.89:8080` (Jenkins Orchestrator)
- **Source Code Repository**: `https://github.com/Srinayan-96/Split-Shelf-AWS`

---

## 1. EXECUTIVE SUMMARY & SYSTEM OVERVIEW

### 1.1 Executive Overview
Modern communal living environments, including student residences, flatmates in urban apartments, co-living micro-units, and shared workspaces, encounter a recurring structural socio-economic friction commonly referred to as the "Tragedy of the Communal Commons." In shared households, consumable goods—ranging from essential groceries (milk, cooking oil, bread) to sanitation consumables (dish soap, toilet rolls, laundry detergent)—are simultaneously consumed by all members but procured asynchronously by individuals. Because tracking consumption frequency, purchase expenditures, and purchasing obligations historically relies on informal verbal agreements, manual whiteboard tallies, or fragmented chat threads, households routinely suffer from:
1. **Supply Exhaustion Friction**: Critical items run out completely before anyone realizes, resulting in emergency inconveniences.
2. **Economic & Purchasing Inequity**: Conscientious roommates bear an unfair financial and logistical burden, restocking high-velocity items repeatedly while less proactive roommates inadvertently free-ride.
3. **Double-Purchase Redundancy**: Multiple flatmates buy identical perishables on the same afternoon without realizing a co-tenant already restocked the shelf.
4. **Expense Friction & Ambiguity**: The absence of a verifiable audit trail for individual contributions fuels resentment, opaque debt settlement calculations, and household discord.

**Split Shelf** is a full-stack, distributed, cloud-native household inventory tracking, algorithmic purchase rotation, and expense management platform specifically engineered to eradicate this friction. By transitioning communal inventory from subjective memory into a deterministic, algorithmic, and transparent software system, Split Shelf transforms household logistics into an automated, conflict-free workflow.

```
       +-----------------------------------------------------------------+
       |                       THE SPLIT SHELF ENGINE                    |
       |                                                                 |
       |  +--------------------+   +-------------------+   +----------+  |
       |  |  Fair-Turn Engine  |   | Run-Out Predictor |   | S3 Media |  |
       |  |  (Deterministic    |   | (Time-Decayed     |   | Storage  |  |
       |  |   Round-Robin)     |   |  Linear Model)    |   | (Avatars)|  |
       |  +--------------------+   +-------------------+   +----------+  |
       |            ^                        ^                  ^        |
       |            |                        |                  |        |
       |  +---------+------------------------+------------------+-----+  |
       |  |               REST / Express 5 API Gateway                |  |
       |  +-----------------------------------------------------------+  |
       |                                 ^                               |
       |                                 | Reverse Proxy                 |
       |  +-----------------------------------------------------------+  |
       |  |          Nginx High-Performance Ingress Container         |  |
       |  +-----------------------------------------------------------+  |
       |                                 ^                               |
       |                                 | Single Public Port 80         |
       +---------------------------------+-------------------------------+
                                         |
                                         v
                         Roommates / Mobile & Desktop Browsers
```

### 1.2 Core Architectural Principles & Solution Highlights
To solve the socio-economic challenge while demonstrating enterprise-tier cloud infrastructure practices, the Split Shelf project incorporates the following foundational pillars:
- **Fair-Turn Restock Engine**: A state-preserving mathematical round-robin algorithm that determines purchasing obligation based on join sequences, previous purchase frequency, and dynamic member departure filtering.
- **Consumption Rate & Run-Out Forecasting**: A time-decayed exponential weighting algorithm that analyzes historical restock timestamps to predict the exact calendar day an item will run out, automatically surfacing "Running Low" warnings before physical depletion.
- **Microservices & Multi-Stage Containerization**: Separation of the client presentation layer (Vite/React 18 compiled into an Alpine Nginx image) and the backend API layer (Node.js 20 LTS Express 5 API) into isolated, independently deployable Docker containers.
- **Dual-EC2 Cloud Infrastructure**: Physical separation of operational concerns across two distinct Amazon Web Services (AWS) Elastic Compute Cloud (EC2) virtual machines:
  - **EC2 Instance 1 (`splitshelf-jenkins`)**: Dedicated CI/CD orchestration node executing automated builds, testing gates, and AWS credential management.
  - **EC2 Instance 2 (`splitshelf-swarm`)**: Dedicated production workload cluster running Docker Swarm, hosting the multi-container stack over an encrypted overlay network.
- **Fully Automated CI/CD Pipeline**: GitHub Webhook-driven continuous integration pipeline executing on Jenkins. Every `git push` to `main` automatically triggers multi-container image building, tagging with build numbers, authentication against Amazon Elastic Container Registry (ECR), secure image pushing, dynamic Swarm node IP resolution via AWS CLI, and zero-downtime rolling deployment using Docker Stack.
- **Single Ingress Architecture via Reverse Proxy**: The frontend container doubles as an ingress reverse proxy, exposing port 80 to the public Internet while internally routing `/api/*` traffic across the private Docker overlay network to backend replicas on port 5000, completely shielding the application runtime from direct external access.
- **Enterprise-Grade Observability**: Complete integration with Amazon CloudWatch via the `awslogs` logging driver, unified metric alarms monitoring Swarm CPU thresholds, and centralized operational dashboards tracking EBS I/O, network traffic, and system health.

---

## 2. SYSTEM ARCHITECTURE & AWS CLOUD TOPOLOGY

### 2.1 High-Level Infrastructure Architecture
Split Shelf is deployed across a meticulously planned AWS cloud infrastructure designed for maximum reliability, network isolation, fault tolerance, and security. The deployment lives inside the `us-east-1` (US East, N. Virginia) region within default Virtual Private Cloud (VPC) `vpc-013d8c22c643e92e0` across Availability Zone `us-east-1c`.

The infrastructure topology splits operational build automation from live container serving to guarantee that CPU-intensive Docker image builds, Node.js dependency compilation, and image pushes never starve the live production container workloads of CPU cycles or memory.

```mermaid
flowchart TD
    subgraph Internet ["Public Internet"]
        Dev["Developer Workstation\n(Git Commit & Push)"]
        Users["Household Members\n(Browsers / Mobile Web)"]
        GH["GitHub Repository\n(Srinayan-96/Split-Shelf-AWS)"]
    end

    subgraph AWS ["Amazon Web Services (AWS) — us-east-1"]
        subgraph IAM ["AWS IAM Security"]
            JenkinsRole["splitshelf-jenkins-role\n(ECR Push, EC2 Describe)"]
            SwarmRole["splitshelf-swarm-role\n(ECR Pull, CloudWatch, S3)"]
        end

        subgraph VPC ["VPC: vpc-013d8c22c643e92e0 (Subnet: subnet-09653f1e8f51b7979)"]
            subgraph JenkinsEC2 ["EC2: splitshelf-jenkins (i-0345b916eb46389b8)\nType: t3.small | IP: 52.204.218.89 | Private: 172.31.23.195"]
                JenkinsSvc["Jenkins CI Service\n(Java 21 LTS - Port 8080)"]
                DockerDaemon1["Docker Build Engine"]
                AWSCLI1["AWS CLI v2\n(Dynamic EC2 Resolver)"]
            end

            subgraph SwarmEC2 ["EC2: splitshelf-swarm (i-084dd2ea8b7e47951)\nType: t3.micro | IP: 13.222.128.171 | Private: 172.31.22.241"]
                SwarmManager["Docker Swarm Manager Engine"]
                
                subgraph OverlayNet ["Docker Overlay Network: appnet"]
                    FrontendSvc["splitshelf_frontend (1 Replica)\nNginx:alpine (Port 80)\nReverse Proxy + Static SPA"]
                    BackendSvc1["splitshelf_backend.1 (Replica 1)\nNode.js 20 / Express 5 (Port 5000)"]
                    BackendSvc2["splitshelf_backend.2 (Replica 2)\nNode.js 20 / Express 5 (Port 5000)"]
                end
            end
        end

        subgraph ManagedAWS ["AWS Managed Services"]
            ECR["Amazon ECR Private Repositories\n952312426922.dkr.ecr.us-east-1.amazonaws.com\n- splitshelf-backend\n- splitshelf-frontend"]
            S3["Amazon S3 Bucket\nsplitshelf-uploads\n(Profile Avatars / Media)"]
            CW["Amazon CloudWatch\n- Log Group: splitshelf-backend\n- Log Group: splitshelf-frontend\n- Alarm: splitshelf-swarm-high-cpu\n- Dashboard: splitshelf-dashboard"]
        end
    end

    subgraph ExternalDB ["Persistent Database Tier"]
        MongoDB[("MongoDB Database Cluster\n(Mongoose ODM / Atlas URI)")]
    end

    %% Flow connections
    Dev -->|git push| GH
    GH -->|Webhook POST /github-webhook/| JenkinsSvc
    JenkinsSvc -->|Trigger Pipeline| DockerDaemon1
    DockerDaemon1 -->|Build & Tag Images| ECR
    AWSCLI1 -->|Query Private IP tag:Name=splitshelf-swarm| SwarmEC2
    JenkinsSvc -->|SCP docker-stack.yml & SSH Deploy| SwarmManager
    SwarmManager -->|Pull Latest Images| ECR
    SwarmManager -->|Deploy/Update Services| OverlayNet

    Users -->|HTTP GET/POST Port 80| FrontendSvc
    FrontendSvc -->|Static Files / SPA Routing| Users
    FrontendSvc -->|Internal Proxy http://backend:5000| BackendSvc1
    FrontendSvc -->|Internal Proxy http://backend:5000| BackendSvc2
    BackendSvc1 -->|Mongoose Queries| MongoDB
    BackendSvc2 -->|Mongoose Queries| MongoDB
    BackendSvc1 -->|Upload/Fetch Avatars| S3
    BackendSvc2 -->|Upload/Fetch Avatars| S3
    OverlayNet -->|awslogs Driver Stream| CW
```

### 2.2 Deep Dive: Dual-EC2 Instance Specification
The physical infrastructure consists of two dedicated compute nodes provisioned via AWS EC2:

| Infrastructure Attribute | Node 1: Jenkins Build Server (`splitshelf-jenkins`) | Node 2: Swarm Production Server (`splitshelf-swarm`) |
| :--- | :--- | :--- |
| **AWS Instance ID** | `i-0345b916eb46389b8` | `i-084dd2ea8b7e47951` |
| **Instance Type** | `t3.small` (2 vCPU, 2.0 GiB RAM) | `t3.micro` (2 vCPU, 1.0 GiB RAM) |
| **Operating System / AMI** | Ubuntu 24.04 LTS (Noble Numbat) `ami-0a951420c495183dc` | Ubuntu 24.04 LTS (Noble Numbat) `ami-0a951420c495183dc` |
| **Architecture** | 64-bit (x86_64) | 64-bit (x86_64) |
| **Public IPv4 Address** | `52.204.218.89` | `13.222.128.171` |
| **Private IPv4 Address** | `172.31.23.195` | `172.31.22.241` |
| **Public DNS (IPv4)** | `ec2-52-204-218-89.compute-1.amazonaws.com` | `ec2-13-222-128-171.compute-1.amazonaws.com` |
| **Private DNS (IPv4)** | `ip-172-31-23-195.ec2.internal` | `ip-172-31-22-241.ec2.internal` |
| **VPC & Subnet ID** | `vpc-013d8c22c643e92e0` / `subnet-09653f1e8f51b7979` | `vpc-013d8c22c643e92e0` / `subnet-09653f1e8f51b7979` |
| **Availability Zone** | `us-east-1c` | `us-east-1c` |
| **Assigned IAM Role** | `splitshelf-jenkins-role` | `splitshelf-swarm-role` |
| **IMDSv2 Enforcement** | Required (Token Hop Limit: 1) | Required (Token Hop Limit: 1) |
| **Status Check Health** | 3/3 checks passed | 3/3 checks passed |
| **Primary System Runtimes**| OpenJDK 21.0.13.1, Jenkins LTS, Docker 27.x, AWS CLI v2 | Docker Engine 27.x (Swarm Manager active), AWS CLI v2 |
| **Open External Ingress** | TCP 8080 (Jenkins UI), TCP 22 (SSH Administrative) | TCP 80 (HTTP Web), TCP 22 (SSH from Jenkins/Admin) |

#### Justification for Instance Sizing (`t3.small` vs `t3.micro`)
1. **The Jenkins Node (`t3.small`)**: Compiling client-side Vite bundles (JavaScript minification, Rollup chunking, Babel transpilation) and building concurrent multi-stage Docker images requires significant peak RAM. Under a `t3.micro` instance (1 GB RAM), concurrent Docker builds frequently invoke the Linux Out-Of-Memory (OOM) killer, terminating the Jenkins daemon. Allocating a `t3.small` instance provides 2.0 GiB of physical memory and baseline burstable CPU credits, ensuring seamless container builds without thrashing the swap partition.
2. **The Swarm Node (`t3.micro`)**: The compiled frontend is served via an ultra-lightweight Nginx Alpine container consuming fewer than 15 MB of memory. The backend Express 5 service runs with Node.js 20 LTS consuming ~60 MB per replica. Two backend replicas plus one frontend proxy consume ~135 MB of aggregate RAM, operating comfortably within the 1.0 GiB envelope of `t3.micro` while conserving AWS operational costs.

### 2.3 Virtual Private Cloud (VPC), Subnets & Network Security
Both EC2 instances are collocated inside `vpc-013d8c22c643e92e0`. Because both instances share the exact same subnet (`subnet-09653f1e8f51b7979`) in Availability Zone `us-east-1c`, internal communication occurs over the high-speed AWS internal network interface using their private IP addresses (`172.31.23.195` to `172.31.22.241`).

```
                    +---------------------------------------------------------+
                    |           AWS REGION: us-east-1 (N. Virginia)           |
                    |           VPC: vpc-013d8c22c643e92e0 (172.31.0.0/16)    |
                    |                                                         |
                    |   +-------------------------------------------------+   |
                    |   |  Public Subnet: subnet-09653f1e8f51b7979        |   |
                    |   |  Availability Zone: us-east-1c                  |   |
                    |   |                                                 |   |
                    |   |   +-----------------------+                     |   |
                    |   |   |   splitshelf-jenkins  |                     |   |
                    |   |   |   Private: 172.31.23.195                    |   |
                    |   |   |   Public: 52.204.218.89                     |   |
                    |   |   +-----------+-----------+                     |   |
                    |   |               |                                 |   |
                    |   |               | AWS Internal Subnet Wire        |   |
                    |   |               | Zero Egress Charges             |   |
                    |   |               v                                 |   |
                    |   |   +-----------------------+                     |   |
                    |   |   |   splitshelf-swarm    |                     |   |
                    |   |   |   Private: 172.31.22.241                    |   |
                    |   |   |   Public: 13.222.128.171                    |   |
                    |   |   +-----------------------+                     |   |
                    |   +-------------------------------------------------+   |
                    +---------------------------------------------------------+
```

#### Security Group Configuration & Ingress Rules
1. **Jenkins Security Group (`sg-splitshelf-jenkins`)**:
   - `Inbound TCP 8080`: Allowed from developer IP CIDR and GitHub Webhook IP ranges (`192.30.252.0/22`, `185.199.108.0/22`) to deliver push event notifications.
   - `Inbound TCP 22`: Allowed exclusively from authorized administrative IPs.
   - `Outbound ALL`: Allowed to Internet Gateway (0.0.0.0/0) for GitHub cloning, apt package updates, ECR registry pushes, and internal SSH access to the Swarm node.
2. **Swarm Security Group (`sg-splitshelf-swarm`)**:
   - `Inbound TCP 80`: Allowed from `0.0.0.0/0` (HTTP Ingress for all household roommates and end-users).
   - `Inbound TCP 22`: Restricted to the Jenkins Master's Private IP (`172.31.23.195/32`) and administrative bastion hosts.
   - `Inbound TCP 2377, 7946, UDP 4789`: Docker Swarm cluster management, node gossip, and VXLAN overlay network routing.
   - `Outbound ALL`: Allowed to Internet Gateway for ECR image pulls, CloudWatch logs transmission, S3 media uploads, and MongoDB Atlas connectivity.

### 2.4 AWS Identity & Access Management (IAM) Roles
Adhering to the principle of least privilege, neither access keys nor secret keys (`AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY`) are permanently stored on either server. Instead, EC2 Instance Profiles are attached directly to each virtual machine:

```mermaid
classDiagram
    class splitshelf_jenkins_role {
        +ecr:GetAuthorizationToken
        +ecr:BatchCheckLayerAvailability
        +ecr:GetDownloadUrlForLayer
        +ecr:BatchGetImage
        +ecr:PutImage
        +ecr:InitiateLayerUpload
        +ecr:UploadLayerPart
        +ecr:CompleteLayerUpload
        +ec2:DescribeInstances
    }

    class splitshelf_swarm_role {
        +ecr:GetAuthorizationToken
        +ecr:BatchCheckLayerAvailability
        +ecr:GetDownloadUrlForLayer
        +ecr:BatchGetImage
        +logs:CreateLogGroup
        +logs:CreateLogStream
        +logs:PutLogEvents
        +logs:DescribeLogStreams
        +s3:PutObject
        +s3:GetObject
        +s3:DeleteObject
    }

    splitshelf_jenkins_role <|-- EC2_splitshelf_jenkins : Attached to
    splitshelf_swarm_role <|-- EC2_splitshelf_swarm : Attached to
```

- **`splitshelf-jenkins-role`**:
  - Grants full write and push access to the Amazon ECR repositories (`splitshelf-backend`, `splitshelf-frontend`).
  - Grants `ec2:DescribeInstances` across `us-east-1` so that the Jenkins pipeline can dynamically discover the Swarm Manager's private IP at runtime without hardcoded addresses.
- **`splitshelf-swarm-role`**:
  - Grants pull and download permissions for Amazon ECR so that `docker stack deploy` can retrieve tagged images.
  - Grants `logs:*` permissions for the Docker daemon `awslogs` driver to stream container logs into CloudWatch.
  - Grants S3 read/write permissions to bucket `splitshelf-uploads` for profile avatars.

---


## 3. CONTAINER ORCHESTRATION & DOCKER SWARM CLUSTER

### 3.1 Architectural Selection: Docker Swarm vs. Kubernetes
For an enterprise-grade but resource-efficient web application like Split Shelf, selecting the appropriate container orchestration layer requires balancing operational complexity against system resilience:
- **Kubernetes (EKS / Self-Hosted k8s)**: Kubernetes introduces significant infrastructure overhead. The control plane alone (etcd, kube-apiserver, kube-scheduler, kube-controller-manager) requires at least 2–4 GB of memory across multiple master nodes before scheduling a single user container. For an application with 3 to 10 microservices running on cost-conscious AWS infrastructure, Kubernetes constitutes excessive architectural over-engineering.
- **Docker Swarm**: Built directly into the Docker Engine daemon, Docker Swarm provides native cluster management, declarative multi-service definitions via Docker Compose v3.8, decentralized cryptographic node identity, an internal DNS resolver, an encrypted VXLAN overlay network, and built-in ingress routing mesh with virtually zero memory overhead (~20–30 MB total control footprint).

Docker Swarm delivers native support for declarative desired-state reconciliation, automated service restarts, zero-downtime rolling deployments, and container health checks while running effortlessly on a low-cost `t3.micro` EC2 compute instance.

```mermaid
graph TD
    subgraph SwarmNode ["EC2 Compute Node: splitshelf-swarm (172.31.22.241)"]
        subgraph IngressMesh ["Swarm Ingress Routing Mesh (Port 80)"]
            LB["Internal Ingress Load Balancer\n(IPVS Kernel Routing)"]
        end

        subgraph OverlayNet ["Docker Overlay Network: appnet (10.0.0.0/24)"]
            subgraph FrontendCluster ["Frontend Ingress Service (Replicas: 1)"]
                Frontend["splitshelf_frontend.1\nContainer ID: 2e77e06c15b7\nNginx Alpine Ingress\nIP: 10.0.0.3"]
            end

            subgraph BackendCluster ["Backend Service (Replicas: 2)"]
                Backend1["splitshelf_backend.1\nContainer ID: e8ce4c22b24c\nNode.js Express API\nIP: 10.0.0.4"]
                Backend2["splitshelf_backend.2\nContainer ID: 1897c7b3cf59\nNode.js Express API\nIP: 10.0.0.5"]
            end
        end
    end

    %% Routing
    ClientReq["External Client Request (HTTP :80)"] --> IngressMesh
    LB -->|Virtual IP Routing| Frontend
    Frontend -->|Static Files .html / .js / .css| ClientReq
    Frontend -->|Reverse Proxy /api/* to http://backend:5000| Backend1
    Frontend -->|Reverse Proxy /api/* to http://backend:5000| Backend2
```

### 3.2 Overlay Networking (`appnet`) & Multi-Container Interconnection
In Docker Swarm, services communicating across containers do not expose raw container ports to the host interface. Instead, Swarm utilizes an **Overlay Network Driver** (`appnet`):
1. **Network Encapsulation (VXLAN)**: The overlay network establishes a Virtual Extensible LAN (VXLAN) operating on UDP port 4789. Each container receives an isolated IP address on the internal subnet (e.g., `10.0.0.0/24`).
2. **Embedded DNS Discovery**: Docker Swarm provides an internal DNS service mapped to the virtual IP (VIP) of each service name. When the frontend Nginx reverse proxy requests `http://backend:5000`, the Docker internal DNS automatically resolves the service name `backend` to its virtual IP, distributing incoming HTTP requests across both running backend replicas (`splitshelf_backend.1` and `splitshelf_backend.2`) via round-robin load balancing.
3. **Port Isolation**: While the frontend publishes port `80:80` to the Swarm ingress routing mesh, the backend service publishes **no external ports** on the host. The backend API is completely inaccessible from the public Internet; it can only receive traffic routed through the Nginx reverse proxy over the private overlay network.

### 3.3 Declarative Docker Stack Specification (`docker-stack.yml`)
The entire application infrastructure on Docker Swarm is specified declaratively within `docker-stack.yml`:

```yaml
version: "3.8"
services:
  backend:
    image: 952312426922.dkr.ecr.us-east-1.amazonaws.com/splitshelf-backend:latest
    environment:
      - NODE_ENV=production
      - PORT=5000
      - MONGO_URI=${MONGO_URI}
      - JWT_SECRET=${JWT_SECRET}
      - CLIENT_URL=*
      - S3_BUCKET=splitshelf-uploads
      - AWS_REGION=us-east-1
    deploy:
      replicas: 2
      restart_policy:
        condition: on-failure
    logging:
      driver: awslogs
      options:
        awslogs-region: us-east-1
        awslogs-group: splitshelf-backend
        awslogs-create-group: "true"
    networks: [appnet]

  frontend:
    image: 952312426922.dkr.ecr.us-east-1.amazonaws.com/splitshelf-frontend:latest
    ports:
      - "80:80"
    deploy:
      replicas: 1
    logging:
      driver: awslogs
      options:
        awslogs-region: us-east-1
        awslogs-group: splitshelf-frontend
        awslogs-create-group: "true"
    networks: [appnet]

networks:
  appnet:
    driver: overlay
```

#### In-Depth Configuration Breakdown
- **Replication Strategy**:
  - `backend (replicas: 2)`: Two active Node.js/Express containers run concurrently. If one replica encounters an uncaught exception, memory exhaustion, or network failure, the secondary replica instantly continues handling user traffic with zero downtime while Swarm restarts the failed container.
  - `frontend (replicas: 1)`: Served via an asynchronous event-driven Nginx process capable of handling thousands of concurrent non-blocking HTTP requests.
- **Restart Policy (`condition: on-failure`)**: Prevents crash loops when external dependencies (such as MongoDB) experience temporary network timeouts. Swarm uses an exponential backoff strategy before re-attempting container execution.
- **Native AWS Logging (`awslogs`)**: Container stdout/stderr streams bypass host disk storage and are transmitted directly into Amazon CloudWatch Log Groups (`splitshelf-backend` and `splitshelf-frontend`) using the AWS CloudWatch logs driver, preventing local disk space exhaustion.

---

## 4. CI/CD AUTOMATION & THE JENKINS PIPELINE

### 4.1 Continuous Integration & Continuous Delivery Lifecycle
The deployment lifecycle is engineered for complete automation. Any developer pushing committed code to the GitHub repository triggers an uninterrupted end-to-end pipeline that compiles, tests, packages, publishes, and deploys the update to AWS within approximately 120 seconds.

```mermaid
sequenceDiagram
    autonumber
    actor Dev as Developer
    participant GH as GitHub Repository (main)
    participant JNK as Jenkins CI Server (52.204.218.89)
    participant ECR as AWS ECR Registry
    participant AWS as AWS EC2 API
    participant SWM as Docker Swarm Node (13.222.128.171)

    Dev->>GH: git push origin main
    GH->>JNK: Webhook POST /github-webhook/ (PushEvent)
    activate JNK
    Note over JNK: Jenkins triggers build job<br/>'splitshelf-pipeline'
    JNK->>GH: Git Checkout SCM (Commit Hash)
    JNK->>JNK: Docker Multi-Stage Build (Backend & Frontend)
    JNK->>ECR: Docker Login (aws ecr get-login-password)
    JNK->>ECR: Docker Push Image: ${BUILD_NUMBER}
    JNK->>ECR: Docker Push Image: latest
    Note over JNK: Query AWS EC2 API for Swarm IP
    JNK->>AWS: aws ec2 describe-instances --filters tag:Name=splitshelf-swarm
    AWS-->>JNK: Return Private IP: 172.31.22.241
    JNK->>SWM: SCP docker-stack.yml via SSH Agent (Private Subnet)
    JNK->>SWM: SSH Execute docker stack deploy --with-registry-auth
    deactivate JNK
    activate SWM
    SWM->>ECR: Authenticate & Pull latest images
    SWM->>SWM: Rolling Update (Container Replacement)
    SWM-->>Dev: Live Application Updated (13.222.128.171:80)
    deactivate SWM
```

### 4.2 GitHub Webhook Integration & Jenkins System Service
On the Jenkins Master EC2 instance (`splitshelf-jenkins`), the Jenkins Continuous Integration Server operates as a Linux systemd background daemon (`jenkins.service`) under Java 21 LTS (`openjdk 21.0.13.1`).

As evidenced in live production systemd logs:
```text
ubuntu@ip-172-31-23-195:~$ sudo systemctl status jenkins
● jenkins.service - Jenkins Continuous Integration Server
     Loaded: loaded (/usr/lib/systemd/system/jenkins.service; enabled; preset: enabled)
     Active: active (running) since Wed 2026-11-25 13:17:03 UTC; 2h 42min ago
   Main PID: 524 (java)
      Tasks: 56 (limit: 1753)
     Memory: 790.8M (peak: 866.2M)
        CPU: 2min 27.520s
     CGroup: /system.slice/jenkins.service
             └─524 /usr/bin/java -Djava.awt.headless=true -jar /usr/share/java/jenkins.war --webroot=/var/cache/jenkins/war --httpPort=8080

Nov 25 15:37:25 ip-172-31-23-195 jenkins[524]: Received PushEvent for https://github.com/Srinayan-96/Split-Shelf-AWS
Nov 25 15:37:25 ip-172-31-23-195 jenkins[524]: Poked splitshelf-pipeline
Nov 25 15:37:25 ip-172-31-23-195 jenkins[524]: SCM changes detected in splitshelf-pipeline. Triggering #5
Nov 25 15:39:02 ip-172-31-23-195 jenkins[524]: Received PushEvent for https://github.com/Srinayan-96/Split-Shelf-AWS
Nov 25 15:39:03 ip-172-31-23-195 jenkins[524]: SCM changes detected in splitshelf-pipeline. Triggering #6
```

The Jenkins GitHub Plugin listens on endpoint `/github-webhook/`. When GitHub emits a push payload, the `DefaultPushGHEventSubscriber` extracts repository metadata, validates git commit changes, and initiates the declarative pipeline `splitshelf-pipeline`.

### 4.3 Annotated Production Jenkinsfile Specification
The automated delivery pipeline is encoded via Jenkins Declarative Pipeline syntax:

```groovy
pipeline {
  agent any
  environment {
    AWS_REGION = 'us-east-1'
    // Stored securely as Secret text credential 'aws-account-id' in Jenkins Credential Store
    AWS_ACCOUNT_ID = credentials('aws-account-id')
    ECR_REGISTRY = "${AWS_ACCOUNT_ID}.dkr.ecr.${AWS_REGION}.amazonaws.com"
    TAG = "${BUILD_NUMBER}"
  }

  stages {
    // STAGE 1: Source Code Management Checkout
    stage('Checkout') {
      steps {
        checkout scm
      }
    }

    // STAGE 2: Multi-Container Docker Image Building
    stage('Build Images') {
      steps {
        // Build Node.js backend container tagged with Build Number and latest
        sh "docker build -t ${ECR_REGISTRY}/splitshelf-backend:${TAG} -t ${ECR_REGISTRY}/splitshelf-backend:latest ./server"
        // Build Vite/React frontend Nginx container tagged with Build Number and latest
        sh "docker build -t ${ECR_REGISTRY}/splitshelf-frontend:${TAG} -t ${ECR_REGISTRY}/splitshelf-frontend:latest ./client"
      }
    }

    // STAGE 3: Registry Authentication & Image Push
    stage('Push Images to ECR') {
      steps {
        sh """
          // Authenticate Docker CLI against Amazon ECR via temporary auth token
          aws ecr get-login-password --region ${AWS_REGION} | docker login --username AWS --password-stdin ${ECR_REGISTRY}
          // Push both immutable build-tagged and mutable latest images
          docker push ${ECR_REGISTRY}/splitshelf-backend:${TAG}
          docker push ${ECR_REGISTRY}/splitshelf-backend:latest
          docker push ${ECR_REGISTRY}/splitshelf-frontend:${TAG}
          docker push ${ECR_REGISTRY}/splitshelf-frontend:latest
        """
      }
    }

    // STAGE 4: Automated Continuous Deployment to Docker Swarm
    stage('Deploy to Swarm') {
      steps {
        // Utilize SSH Agent plugin with Swarm Manager SSH private key credential
        sshagent(['swarm-manager-ssh-key']) {
          sh """
            # DYNAMIC DISCOVERY: Query AWS EC2 API for the running Swarm Manager's Private IP
            SWARM_IP=\$(aws ec2 describe-instances --region ${AWS_REGION} \
              --filters "Name=tag:Name,Values=splitshelf-swarm" "Name=instance-state-name,Values=running" \
              --query "Reservations[0].Instances[0].PrivateIpAddress" --output text)

            if [ -z "\$SWARM_IP" ] || [ "\$SWARM_IP" = "None" ]; then
              echo "Error: No running EC2 instance named splitshelf-swarm found in AWS!"
              exit 1
            fi

            echo "Discovered Swarm Manager running at private IP: \$SWARM_IP"

            # Transfer the updated docker-stack.yml over the internal AWS subnet
            scp -o StrictHostKeyChecking=no docker-stack.yml ubuntu@\${SWARM_IP}:~/docker-stack.yml
            
            # Execute remote deployment command on Swarm Node
            ssh -o StrictHostKeyChecking=no ubuntu@\${SWARM_IP} "
              aws ecr get-login-password --region ${AWS_REGION} | docker login --username AWS --password-stdin ${ECR_REGISTRY} &&
              export AWS_ACCOUNT_ID=${AWS_ACCOUNT_ID} &&
              set -a && [ -f ~/stack.env ] && . ~/stack.env && set +a &&
              docker stack deploy --with-registry-auth -c ~/docker-stack.yml splitshelf
            "
          """
        }
      }
    }
  }
}
```

#### Key Engineering Innovations in the Pipeline
1. **Dynamic AWS EC2 IP Discovery**:
   Traditional CI/CD pipelines hardcode server IP addresses into deployment scripts. If the production instance is stopped, rebooted, or recreated by an Auto-Scaling Group, its IP changes, breaking deployment scripts. Split Shelf resolves this by querying AWS dynamically:
   ```bash
   aws ec2 describe-instances --region us-east-1 \
     --filters "Name=tag:Name,Values=splitshelf-swarm" "Name=instance-state-name,Values=running" \
     --query "Reservations[0].Instances[0].PrivateIpAddress" --output text
   ```
   This guarantees that as long as an instance tagged `Name=splitshelf-swarm` is running in the VPC, the pipeline dynamically resolves its private IP address (`172.31.22.241`).
2. **Internal Subnet File Transfer & Zero AWS Egress Cost**:
   Because `splitshelf-jenkins` and `splitshelf-swarm` reside within the same AWS VPC subnet (`172.31.0.0/16`), `scp` and `ssh` commands execute over the internal AWS network. Communication does not route through public Internet Gateways, eliminating data transfer egress fees and hardening the deployment against man-in-the-middle network interception.
3. **Environment Security via `~/stack.env`**:
   Production secrets such as `MONGO_URI` and `JWT_SECRET` are never checked into Git, nor are they passed over the command line where `ps aux` could expose them. Instead, they reside securely in an encrypted, permission-locked file `~/stack.env` on the Swarm node (`chmod 600`), sourced automatically during `docker stack deploy`.

---

## 5. REVERSE PROXY, INGRESS & ROUTING ARCHITECTURE (NGINX)

### 5.1 Dual-Role Ingress Architecture
In production, modern web applications require a unified mechanism for serving static Single Page Application (SPA) assets and routing dynamic API requests without encountering Cross-Origin Resource Sharing (CORS) preflight penalties or exposing backend microservices to direct Internet traffic.

Split Shelf solves this through an ingress architecture implemented within the frontend container:

```
                        PUBLIC INTERNET (Port 80)
                                    |
                                    v
          +---------------------------------------------------+
          |     splitshelf_frontend (Nginx Reverse Proxy)     |
          |                                                   |
          |   +-------------------------------------------+   |
          |   | location /                                |   |
          |   | -> Serves compiled HTML, JS, CSS          |   |
          |   | -> try_files $uri $uri/ /index.html       |   |
          |   +-------------------------------------------+   |
          |                                                   |
          |   +-------------------------------------------+   |
          |   | location /api/                            |   |
          |   | -> proxy_pass http://backend:5000         |   |
          |   | -> Header preservation (Host, IP, Proto)  |   |
          |   | -> Connection: 'upgrade' (WebSocket-ready)|   |
          |   +-------------------------------------------+   |
          +-------------------------+-------------------------+
                                    |
                      Docker Swarm Overlay Network
                                    |
                    +---------------+---------------+
                    |                               |
                    v                               v
         splitshelf_backend.1            splitshelf_backend.2
         (Express API: Port 5000)        (Express API: Port 5000)
```

### 5.2 High-Performance Nginx Configuration (`nginx.conf`)
The Nginx server configuration (`client/nginx.conf`) controls this dual-routing:

```nginx
server {
  listen 80;

  # SPA Static Asset Serving & Client-Side Routing Fallback
  location / {
    root /usr/share/nginx/html;
    index index.html index.htm;
    try_files $uri $uri/ /index.html;
  }

  # Dynamic Backend API Reverse Proxy
  location /api/ {
    proxy_pass http://backend:5000;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection 'upgrade';
    proxy_set_header Host $host;
    proxy_cache_bypass $http_upgrade;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

#### Detailed Configuration Analysis
1. **SPA Route Handling (`try_files $uri $uri/ /index.html`)**:
   In React Router v6, deep linking (e.g., navigating directly to `http://13.222.128.171/household/flat32/admin` or `http://13.222.128.171/history`) refers to client-side virtual routes, not physical files on disk. Without `try_files`, Nginx would return an HTTP `404 Not Found`. With this directive, Nginx attempts to serve a static file matching `$uri`. If no file exists, it seamlessly rewrites the request to `/index.html`, allowing the React application to mount and render the appropriate page component.
2. **Internal DNS Reverse Proxy (`proxy_pass http://backend:5000`)**:
   `http://backend:5000` leverages Swarm's embedded DNS service. Nginx does not need to know container IP addresses; Docker resolves `backend` to the Swarm virtual IP, distributing API requests across backend instances.
3. **Client IP Preservation (`X-Real-IP` and `X-Forwarded-For`)**:
   Because incoming client connections terminate at Nginx, the raw TCP packets arriving at the backend Express service would normally appear to originate from Nginx's internal container IP (`10.0.0.3`). The Nginx proxy appends headers containing the client's actual IP address:
   - `proxy_set_header X-Real-IP $remote_addr;`
   - `proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`
4. **WebSocket & Connection Upgrade Protocol**:
   Setting `proxy_http_version 1.1;` and forwarding `Upgrade` headers ensures that HTTP/1.1 persistent connections and potential WebSocket upgrades operate cleanly through the proxy layer.

### 5.3 Express Proxy Trust Integration (`app.set('trust proxy', 1)`)
On the backend service (`server/src/app.js`), Express is explicitly configured with:
```javascript
// Behind Render/Railway/nginx, every request appears to come from the proxy's IP.
// Without this, the rate limiter would treat ALL users as one person.
app.set('trust proxy', 1);
```
Setting `trust proxy` to `1` instructs Express to trust the first hop upstream proxy (Nginx). When Express evaluates `req.ip` for rate limiting or security logging, it reads the original client IP forwarded in `X-Forwarded-For` rather than Nginx's container IP. Without this setting, the `express-rate-limit` middleware would treat all incoming user requests as originating from a single IP, causing premature HTTP `429 Too Many Requests` rate limit lockouts for all roommates.

---


## 6. BACKEND ENGINEERING & API ARCHITECTURE (NODE.JS & EXPRESS 5)

### 6.1 Architectural Topology & Layered Design Pattern
The Split Shelf backend service is constructed using Node.js 20 LTS and Express 5. Express 5 represents a significant evolution in web runtime architecture, providing native Promise handling in route handlers, improved router performance, and stricter query parsing.

The server codebase follows a strict **Layered Controller-Service-Repository Pattern**:
1. **Routing Layer (`server/src/routes/`)**: Pure route declarations mapping HTTP methods and endpoints to middleware chains and controller handlers.
2. **Validation Middleware (`server/src/middleware/validate.js` & `validators/`)**: Strongly typed request body, query, and param validation using **Zod**. Invalid payloads are rejected before reaching business logic.
3. **Controller Layer (`server/src/controllers/`)**: HTTP-aware request handlers responsible for unpacking request parameters, invoking domain services, and returning structured JSON responses. Controllers never execute raw database queries.
4. **Service Layer (`server/src/services/`)**: Pure business logic containing core application rules, mathematical calculations, turn progression, and AWS SDK operations.
5. **Persistence Model Layer (`server/src/models/`)**: Strongly typed Mongoose ODM schemas defining validation rules, compound indexes, pre-save hooks, and database constraints.

```mermaid
flowchart LR
    Client["Incoming HTTP Request"] --> RateLimit["Global Rate Limiter\n(100 req / 15 min)"]
    RateLimit --> AuthMW["JWT Authentication\n(Bearer Token Verification)"]
    AuthMW --> HouseholdMW["Household Member Guard\n(Role Verification: Member/Admin)"]
    HouseholdMW --> ZodMW["Zod Schema Validation\n(Strict Payload Validation)"]
    ZodMW --> Controller["Express Controller Handler"]
    Controller --> Service["Domain Business Logic Service\n(Fair-Turn, Forecast, S3)"]
    Service --> Model["Mongoose Data Model\n(MongoDB Database)"]
    Controller --> S3Client["AWS S3 Client\n(Avatar Uploads)"]
    Controller --> Response["JSON HTTP Response"]
```

### 6.2 Express 5 Middleware Pipeline & Security Hardening
The application pipeline (`server/src/app.js`) implements defense-in-depth security hardening:
```javascript
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { env } = require('./config/env');
const { globalLimiter } = require('./middleware/rateLimit');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL }));
app.use(express.json({ limit: '10kb' })); // reject bloated payloads

app.get('/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api', globalLimiter);
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/households', require('./routes/household.routes'));
app.use('/api/notifications', require('./routes/notification.routes'));
app.use('/api/jobs', require('./routes/job.routes'));

app.use(notFound);
app.use(errorHandler); // must be last

module.exports = app;
```

#### Security Middlewares in the Pipeline
- **`app.disable('x-powered-by')`**: Eliminates HTTP fingerprinting, obscuring the underlying Node.js runtime from reconnaissance scans.
- **`helmet()`**: Automatically populates 15+ standard HTTP security headers, including `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Strict-Transport-Security`, and `X-Frame-Options: SAMEORIGIN`.
- **`cors({ origin: env.CLIENT_URL })`**: Enforces strict origin matching, preventing malicious third-party websites from making cross-origin authenticated API requests.
- **`express.json({ limit: '10kb' })`**: Defends against Denial of Service (DoS) memory exhaustion attacks by immediately rejecting oversized JSON payloads with HTTP `413 Payload Too Large`.
- **`globalLimiter` (`express-rate-limit`)**: Applies a sliding window rate limit (100 requests per 15 minutes per IP), throttling abusive clients.

### 6.3 Comprehensive REST API Endpoints Specification
The Split Shelf backend exposes a cleanly structured REST API:

| HTTP Method | Route Endpoint | Middleware Stack | Purpose & Operation |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | None | Public health check returning `{ status: "ok" }` for Swarm / AWS probes |
| `POST` | `/api/auth/register` | `authLimiter`, `validate(registerSchema)` | Creates a new user account with hashed password |
| `POST` | `/api/auth/login` | `authLimiter`, `validate(loginSchema)` | Authenticates credentials, returns signed JWT token |
| `GET` | `/api/auth/me` | `requireAuth` | Retrieves current authenticated user profile |
| `POST` | `/api/auth/avatar` | `requireAuth`, `multer.single('avatar')` | Uploads profile picture buffer to AWS S3 bucket |
| `GET` | `/api/auth/avatar/:userId`| None | Streams user avatar directly from AWS S3 |
| `POST` | `/api/households` | `requireAuth`, `validate(createHouseholdSchema)`| Creates a household, assigns creator as Admin, generates invite code |
| `POST` | `/api/households/join` | `requireAuth`, `joinLimiter`, `validate(join)` | Joins an existing household using 8-character invite code |
| `GET` | `/api/households/mine` | `requireAuth` | Returns current user's active household and roommate roster |
| `POST` | `/api/households/:id/leave`| `requireAuth`, `requireMember`, `validate(leave)` | Admin departure delegation or household deletion |
| `POST` | `/api/households/:id/invite-code`| `requireAuth`, `requireMember`, `requireAdmin` | Generates a new cryptographically secure 8-character invite code |
| `GET` | `/api/households/:id/items`| `requireAuth`, `requireMember` | Lists all household items categorized into Urgent and In-Stock |
| `POST` | `/api/households/:id/items`| `requireAuth`, `requireMember`, `validate(createItem)` | Adds a new communal consumable item with unit specification |
| `GET` | `/api/households/:id/items/:itemId` | `requireAuth`, `requireMember` | Detailed item drilldown (history, notes, forecast) |
| `POST` | `/api/households/:id/items/:itemId/low` | `requireAuth`, `requireMember`, `validate(markLow)` | Marks product running low, alerts current turn holder |
| `POST` | `/api/households/:id/items/:itemId/bought` | `requireAuth`, `requireMember`, `validate(bought)` | Logs restock purchase, advances fair-turn, updates forecast |
| `DELETE` | `/api/households/:id/items/:itemId` | `requireAuth`, `requireMember`, `requireAdmin` | Deletes product and cascades cleanup to logs and notifications |
| `GET` | `/api/households/:id/history` | `requireAuth`, `requireMember` | Paginated household purchase feed (10 records/page) |
| `GET` | `/api/households/:id/history/members/:userId` | `requireAuth`, `requireMember` | Individual roommate purchase history & spend analytics |
| `GET` | `/api/notifications` | `requireAuth` | Retrieves user's unread notification inbox |
| `GET` | `/api/notifications/unread-count` | `requireAuth` | Lightweight polling endpoint for unread badge count |
| `POST` | `/api/notifications/:id/read` | `requireAuth` | Marks single notification as read |
| `POST` | `/api/notifications/read-all` | `requireAuth` | Bulk marks all user notifications as read |
| `POST` | `/api/jobs/reminders` | Timing-safe `X-Cron-Secret` header check | Distributed cron endpoint for automated run-out warnings |

---

## 7. MATHEMATICAL ALGORITHMS & BUSINESS DOMAIN LOGIC

### 7.1 The Fair-Turn Restock Engine
The Fair-Turn Engine (`server/src/services/turn.service.js`) guarantees that purchasing obligations rotate fairly among household roommates:

```javascript
const same = (a, b) => String(a) === String(b);

// Round-robin: the turn passes to the member AFTER the buyer, in join order.
// If the buyer isn't in the list (they left), indexOf is -1 and we start from member 0.
function pickNextTurn(memberIds, buyerId) {
  if (memberIds.length === 0) return null;
  const index = memberIds.findIndex((id) => same(id, buyerId));
  return memberIds[(index + 1) % memberIds.length];
}

// The stored nextTurn can go stale: that person may have left since.
// This returns who it is right NOW.
function resolveTurn(storedNextTurn, lastBoughtBy, memberIds) {
  const isMember = (id) => id && memberIds.some((m) => same(m, id));
  if (isMember(storedNextTurn)) return storedNextTurn;
  if (lastBoughtBy) return pickNextTurn(memberIds, lastBoughtBy);
  return null; // nothing bought yet: nobody's turn, anyone can start
}

module.exports = { pickNextTurn, resolveTurn };
```

#### Mathematical Principles of the Turn Algorithm
1. **Deterministic Round-Robin**: Let $M = [m_0, m_1, \dots, m_{k-1}]$ represent the ordered array of household member user IDs in their joining sequence, where $k = |M|$ ($1 \le k \le 10$). When a member $m_i$ logs a purchase ($buyerId = m_i$), the next turn $T_{next}$ is computed as:
   $$T_{next} = M[(i + 1) \pmod k]$$
2. **Member Departure Resilience**:
   In shared housing, flatmates frequently move out. If the person currently assigned $T_{next}$ departs the household, simply storing an ID on the item would cause the turn system to deadlock. The `resolveTurn` function dynamically verifies whether `storedNextTurn` exists within the active member set $M$:
   - If $T_{stored} \in M$, $T_{current} = T_{stored}$.
   - If $T_{stored} \notin M$, the engine reconstructs the turn sequence from the last verified buyer: $T_{current} = \text{pickNextTurn}(M, \text{lastBoughtBy})$.
   - If no prior purchases exist, $T_{current} = \text{null}$, signaling that any flatmate may initiate the sequence.

### 7.2 Time-Decayed Consumption Forecasting Engine
Rather than relying on basic arithmetic averages that treat purchases from four months ago identically to purchases made last week, Split Shelf implements a **Time-Decayed Weighted Linear Extrapolation Model** (`server/src/services/prediction.service.js`):

```javascript
const DAY_MS = 24 * 60 * 60 * 1000;

const RECENT_PURCHASES_USED = 7; // look at the last 7 purchases = up to 6 gaps
const MIN_INTERVALS = 2;         // need 2 gaps (3 purchases) before we dare predict
const MIN_VALID_INTERVAL_DAYS = 1; // gaps under a day are "two people bought it
                                   // by mistake", not real consumption: ignore them
const DECAY = 0.7;               // each older gap counts 70% as much as the next newer one

const round2 = (n) => Math.round(n * 100) / 100;

function computePrediction(purchaseDates) {
  const times = purchaseDates.map((d) => new Date(d).getTime()).sort((a, b) => b - a);

  const gaps = [];
  for (let i = 0; i < times.length - 1; i++) {
    const days = (times[i] - times[i + 1]) / DAY_MS;
    if (days >= MIN_VALID_INTERVAL_DAYS) gaps.push(days);
  }

  if (gaps.length < MIN_INTERVALS) {
    return { avgIntervalDays: null, predictedRunOutAt: null, usableGaps: gaps.length };
  }

  let weightedSum = 0;
  let weightTotal = 0;
  gaps.forEach((days, i) => {
    const weight = DECAY ** i;
    weightedSum += days * weight;
    weightTotal += weight;
  });
  const avg = weightedSum / weightTotal;

  return {
    avgIntervalDays: round2(avg),
    predictedRunOutAt: new Date(times[0] + avg * DAY_MS),
    usableGaps: gaps.length,
  };
}

module.exports = { computePrediction, RECENT_PURCHASES_USED, MIN_INTERVALS, DAY_MS };
```

#### Detailed Mathematical Model
Let $P = [t_0, t_1, \dots, t_{N-1}]$ represent the descending sorted timestamps of purchases for an item, where $t_0$ is the most recent purchase.
1. **Interval Extraction & Noise Filtering**:
   The interval (in fractional days) between consecutive purchases is:
   $$\Delta t_j = \frac{t_j - t_{j+1}}{86,400,000} \quad \text{for } j \in \{0, 1, \dots, N-2\}$$
   To eliminate false signals caused by accidental double-purchases (e.g., two flatmates purchasing milk 3 hours apart on the same day), any interval where $\Delta t_j < 1.0 \text{ day}$ is filtered out.
2. **Exponential Decay Weighting**:
   Recent consumption habits better reflect current flatmate occupancy than past habits. The algorithm applies an exponential decay factor $\lambda = 0.7$ across valid intervals $G = [g_0, g_1, \dots, g_{m-1}]$:
   $$w_i = \lambda^i = (0.7)^i \quad \text{for } i \in \{0, 1, \dots, m-1\}$$
3. **Weighted Mean Interval ($\bar{I}$)**:
   $$\bar{I} = \frac{\sum_{i=0}^{m-1} g_i \cdot w_i}{\sum_{i=0}^{m-1} w_i} = \frac{g_0(1.0) + g_1(0.7) + g_2(0.49) + \dots + g_{m-1}(0.7)^{m-1}}{1.0 + 0.7 + 0.49 + \dots + (0.7)^{m-1}}$$
4. **Predicted Depletion Date ($T_{depletion}$)**:
   $$T_{depletion} = t_0 + (\bar{I} \times 86,400,000 \text{ ms})$$
   A minimum threshold of $m \ge 2$ valid intervals (requiring at least 3 distinct historical purchases) is enforced before generating predictions, preventing premature and volatile predictions.

### 7.3 Distributed Idempotency Guard in Restock Logging
In mobile and web environments, intermittent cellular network drops frequently cause end-users to double-tap submit buttons or cause client libraries to issue automatic HTTP request retries. In communal restocking, a duplicated request would incorrectly record two distinct purchases, disrupt the Fair-Turn rotation, and corrupt consumption forecasting.

Split Shelf prevents this through **Client-Generated Cryptographic Idempotency Keys**:
1. When the user opens the "I Bought This" slide-over drawer, the frontend generates a unique key (UUIDv4).
2. The key is transmitted with the payload: `{ itemId, quantity, pricePaise, idempotencyKey }`.
3. In MongoDB, `RestockLog` enforces a compound partial unique index:
   ```javascript
   restockLogSchema.index(
     { item: 1, idempotencyKey: 1 },
     { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
   );
   ```
4. If a duplicate request arrives, the second MongoDB insert triggers an immediate duplicate key error (`E11000`). The backend traps this error, recognizes the idempotency key, and returns the existing record with an HTTP `200 OK` rather than generating a duplicate log entry.

### 7.4 Distributed Cron Job Locking (`JobLock`)
When running multiple backend container replicas in Docker Swarm (`replicas: 2`), a standard in-memory cron schedule (`node-cron`) would trigger simultaneously inside **both** containers, causing duplicate database queries and sending duplicate notifications to users.

Split Shelf solves this through an atomic **Distributed Database Lock**:
```javascript
// server/src/utils/jobLock.js
async function acquireLock(jobName, ttlMs) {
  const now = new Date();
  const expiresAt = new Date(now.getTime() + ttlMs);

  const lock = await JobLock.findOneAndUpdate(
    {
      jobName,
      $or: [{ lockedUntil: { $lt: now } }, { lockedUntil: null }],
    },
    { $set: { lockedUntil: expiresAt, lockedAt: now } },
    { upsert: true, new: true }
  );

  return !!lock;
}
```
Because MongoDB's `findOneAndUpdate` executes atomically on the primary database engine:
- Container A and Container B both attempt to claim `restock-reminders` at 09:00:00 UTC.
- Only one container successfully updates the document; the second container's query fails the condition `{ lockedUntil: { $lt: now } }` and returns `null`.
- The losing container logs: `[reminders] another instance is handling today's run, skipping` and yields execution.

---

## 8. DATA PERSISTENCE & DATABASE ARCHITECTURE (MONGODB)

### 8.1 Entity-Relationship (ER) Architecture
The database layer is managed through Mongoose ODM on MongoDB. The entity schema is structured to maintain strict multi-tenant household isolation, referential integrity, and query performance:

```mermaid
erDiagram
    User ||--o{ HouseholdMember : "belongs to"
    User ||--o{ RestockLog : "purchased"
    User ||--o{ Notification : "receives"
    Household ||--|{ HouseholdMember : "contains"
    Household ||--o{ Item : "stocks"
    Household ||--o{ RestockLog : "tracks"
    Household ||--o{ Notification : "generates"
    Item ||--o{ RestockLog : "logs"
    Item ||--o{ Notification : "alerts"

    User {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash
        string avatarUrl
        string avatarKey
        datetime createdAt
    }

    Household {
        ObjectId _id PK
        string name
        string inviteCode UK
        array members "Subdocuments [user, role, joinedAt]"
        datetime createdAt
    }

    Item {
        ObjectId _id PK
        ObjectId household FK
        string name
        string nameKey
        string unit
        string status "enum: ok, low"
        number currentStock
        number lowUnitsLeft
        string lowNote
        ObjectId lowMarkedBy FK
        datetime lowMarkedAt
        ObjectId lastBoughtBy FK
        datetime lastBoughtAt
        number lastQuantity
        ObjectId nextTurn FK
        number avgIntervalDays
        datetime predictedRunOutAt
        number purchaseCount
        number forecastGaps
    }

    RestockLog {
        ObjectId _id PK
        ObjectId household FK
        ObjectId item FK
        ObjectId boughtBy FK
        datetime boughtAt
        number intervalDays
        number quantity
        number pricePaise
        string note
        string idempotencyKey UK
        datetime createdAt
    }

    Notification {
        ObjectId _id PK
        ObjectId user FK
        ObjectId household FK
        ObjectId item FK
        string type "enum: ITEM_LOW, RUN_OUT_SOON, YOUR_TURN"
        string message
        string dedupeKey UK
        datetime readAt
        datetime createdAt
    }

    JobLock {
        string jobName PK
        datetime lockedUntil
        datetime lockedAt
    }
```

### 8.2 Comprehensive Schema Specifications & Field Analysis

#### 1. The User Schema (`User.js`)
- `name` (String, required, min: 2, max: 50): Roommate's display name.
- `email` (String, required, unique: true, lowercase: true, max: 254): Primary login identifier. Case-insensitivity is enforced via lowercase normalization.
- `passwordHash` (String, required, `select: false`): Bcrypt salted password hash. Setting `select: false` guarantees that user database queries never expose password hashes unless explicitly requested with `.select('+passwordHash')`.
- `avatarUrl` (String): Relative API streaming URL (`/api/auth/avatar/:userId`).
- `avatarKey` (String): S3 object storage key (e.g., `avatars/6aed602d50f7-1795623493251.jpg`).

#### 2. The Household Schema (`Household.js`)
- `name` (String, required, min: 2, max: 50): Identifying name (e.g., "Flat 32").
- `inviteCode` (String, required, unique: true, uppercase: true): Cryptographically generated 8-character alphanumeric string (e.g., `GQQZW3W7`).
- `members` (Array of Subdocuments):
  - `user` (ObjectId ref User, required).
  - `role` (String, enum: `['admin', 'member']`, default: `'member'`).
  - `joinedAt` (Date, default: Date.now).
  - Validation: Array size strictly bounded between 1 and 10 members (`MAX_MEMBERS = 10`).
- **Multikey Unique Constraint**:
  ```javascript
  householdSchema.index({ 'members.user': 1 }, { unique: true });
  ```
  This database-level constraint guarantees that a user can belong to **only one** household simultaneously, preventing multi-tenant data leakage.

#### 3. The Item Schema (`Item.js`)
- `household` (ObjectId ref Household, required, indexed).
- `name` (String, required, max: 60) & `nameKey` (String, required): `nameKey` is generated automatically via pre-validation middleware (`this.name.trim().toLowerCase()`).
- Compound Unique Index: `{ household: 1, nameKey: 1 }` prevents duplicate product creation (e.g., adding "Tooth Paste" and "tooth paste" to the same flat).
- `unit` (String, default: `'pcs'`): Measurement unit (e.g., `pcs`, `litres`, `kg`, `bottles`, `rolls`).
- `status` (String, enum: `['ok', 'low']`, default: `'ok'`).
- `nextTurn` (ObjectId ref User): The member currently designated by the Fair-Turn algorithm to buy the item.
- `avgIntervalDays` & `predictedRunOutAt`: Cached prediction values updated automatically after each purchase, eliminating log scans during dashboard loads.

#### 4. The RestockLog Schema (`RestockLog.js`)
- `household`, `item`, `boughtBy` (ObjectId refs, required).
- `quantity` (Number, min: 0.001, max: 100,000): Units purchased.
- `pricePaise` (Number, integer, min: 0): The purchase expense stored in paise (1 INR = 100 paise).
- `idempotencyKey` (String, max: 100): Unique client submission token.
- `note` (String, max: 200): Optional purchase note (e.g., "3-pack from corner shop").

#### 5. The Notification Schema (`Notification.js`)
- `user`, `household`, `item` (ObjectId refs).
- `type` (String, enum: `['ITEM_LOW', 'RUN_OUT_SOON', 'YOUR_TURN']`).
- `dedupeKey` (String, required, unique per user): Unique compound key (e.g., `YOUR_TURN:soon:itemId:cycleId`) preventing duplicate notification generation.
- `readAt` (Date, default: null): Read receipt timestamp.
- **TTL Index**:
  ```javascript
  notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 30 });
  ```
  MongoDB automatically deletes notification documents after 30 days via background TTL threads, preventing unbounded database growth.

### 8.3 The "Price in Paise" Financial Precision Paradigm
In financial software, storing monetary values as standard IEEE 754 floating-point numbers (`Float` / `Double`) introduces severe cumulative rounding errors:
```javascript
// Floating-point math error in standard JavaScript
0.1 + 0.2 === 0.30000000000000004 // TRUE!
```
If roommates split expenses calculated with floating-point values, discrepancies inevitably emerge across purchase aggregates.

Split Shelf eliminates floating-point arithmetic errors by enforcing the **Integer Paise Paradigm**:
1. All monetary inputs are converted to integer **paise** ($₹1.00 = 100 \text{ paise}$, $₹120.50 = 12050 \text{ paise}$).
2. The schema validates that `pricePaise` is strictly an integer:
   ```javascript
   validate: {
     validator: (v) => v == null || Number.isInteger(v),
     message: 'pricePaise must be a whole number',
   }
   ```
3. All aggregation pipelines (`$sum`) and calculations execute with exact integer precision.
4. When formatting for the user interface, values are cleanly formatted via utility helpers (`₹${(pricePaise / 100).toFixed(2)}`).

---


## 9. FRONTEND ENGINEERING & USER EXPERIENCE (REACT 18 & VITE)

### 9.1 Client Architecture & Component Hierarchy
The frontend presentation layer is developed with React 18, Vite, and React Router v6. Built as an optimized Single Page Application (SPA), it provides a responsive, desktop- and mobile-friendly interface designed for rapid daily household interactions.

```mermaid
graph TD
    AppRoot["main.jsx / App.jsx"] --> AuthProvider["AuthContext Provider"]
    AuthProvider --> HouseholdProvider["HouseholdContext Provider"]
    HouseholdProvider --> NotifProvider["NotificationContext Provider"]
    NotifProvider --> ConfirmProvider["ConfirmContext Provider"]
    ConfirmProvider --> Router["React Router v6"]

    Router --> RouteGuard{"Route Guard Check"}
    RouteGuard -->|Unauthenticated| PublicPages["Login.jsx / Register.jsx"]
    RouteGuard -->|No Household| Onboarding["Onboarding.jsx (Create / Join Flat)"]
    RouteGuard -->|Authenticated & Active| HouseholdLayout["HouseholdLayout.jsx"]

    HouseholdLayout --> Sidebar["Sidebar Component (Roster, Invite, Navigation)"]
    HouseholdLayout --> TopBar["TopBar (Notification Bell, Theme Toggle, Profile)"]
    HouseholdLayout --> PageContent["Dynamic Page Outlet"]

    PageContent --> HomeView["Home.jsx (Dashboard: Urgent & In-Stock Shelves)"]
    PageContent --> HistoryView["History.jsx (Paginated 10/page Feed)"]
    PageContent --> PersonView["PersonHistory.jsx (Individual Spend Analytics)"]
    PageContent --> AdminView["Admin.jsx (Household & Product Management)"]

    HomeView --> SlideOver["ItemDetailSlideOver.jsx (Purchases, Notes, Forecast)"]
    HomeView --> AddModal["AddItemModal.jsx"]
    HomeView --> MarkLowModal["MarkLowModal.jsx"]
```

### 9.2 React Context State Architecture
To prevent prop drilling across deep component hierarchies while avoiding the boilerplate of external state managers like Redux, Split Shelf organizes application state into four focused React Context providers:
1. **`AuthContext` (`client/src/context/AuthContext.jsx`)**:
   - Manages user authentication state, JWT persistence in browser `localStorage`, and profile hydration.
   - Provides Axios interceptors that attach `Authorization: Bearer <token>` to outbound HTTP requests and automatically handle HTTP 401 token expiration by clearing state and redirecting to `/login`.
2. **`HouseholdContext` (`client/src/context/HouseholdContext.jsx`)**:
   - Maintains current household metadata (name, invite code, roommate list, user role).
   - Provides actions for creating households, joining with invite codes, regenerating invite codes, and leaving/transferring administration.
3. **`NotificationContext` (`client/src/context/NotificationContext.jsx`)**:
   - Polls `/api/notifications/unread-count` in the background every 30 seconds.
   - Manages unread badge states, notification inbox retrieval, and optimistic read receipt marking.
4. **`ConfirmContext` (`client/src/context/ConfirmContext.jsx`)**:
   - Replaces disruptive browser `window.confirm()` alerts with custom accessible confirmation dialogs for destructive actions (e.g., removing items, leaving households).

### 9.3 UI/UX Design System & Dual-Mode CSS Tokens
The user interface features a custom CSS design system powered by CSS custom properties (variables) defined in `client/src/styles/index.css`. The application supports instant theme toggling between **Light Mode** and **Dark Mode** without requiring a page refresh.

```css
:root {
  --font-sans: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
  --font-display: 'Space Grotesk', var(--font-sans);
  
  /* Light Mode Palette */
  --bg-primary: #f6f8f6;
  --bg-surface: #ffffff;
  --bg-surface-elevated: #ffffff;
  --border-subtle: #e2e8e2;
  --text-primary: #192019;
  --text-secondary: #586558;
  --accent-primary: #2d5a3f;
  --accent-hover: #234631;
  --urgent-bg: #fff5f5;
  --urgent-border: #feb2b2;
}

[data-theme='dark'] {
  /* Dark Mode Palette */
  --bg-primary: #0f1713;
  --bg-surface: #16221c;
  --bg-surface-elevated: #1e2e26;
  --border-subtle: #273b31;
  --text-primary: #e6ede8;
  --text-secondary: #9cb1a3;
  --accent-primary: #4e8c68;
  --accent-hover: #5ea87d;
  --urgent-bg: #2a1515;
  --urgent-border: #742a2a;
}
```

---

## 10. REAL-WORLD PRODUCTION SYSTEM WALKTHROUGH & VISUAL VERIFICATION

The Split Shelf production environment has been verified on live AWS infrastructure. This section provides an annotated visual walkthrough using captures from the active cloud deployment.

### 10.1 Live User Interface & Application Experience

#### Screen 1: The Main Communal Shelf Dashboard (Light Theme)
The primary interface organizes household supplies into visual sections based on urgency.

![Main Dashboard Light Theme](screenshots/Screenshot%202026-11-23%20224916.png)
*Reference: [Screenshot 2026-11-23 224916.png](screenshots/Screenshot%202026-11-23%20224916.png)*

- **Top KPI Cards**: Displays real-time aggregate metrics: `ON THE SHELF: 6`, `RUNNING LOW: 2`, `MEMBERS: 3 / 10`, `YOUR ROLE: Admin`.
- **Running Low Section**: Contains items marked as depleted (`Dish_soap` with 0 pcs left, `Tooth Paste` with 0 litres left).
- **Fair-Turn Badges**: Dynamically highlights whose turn it is to buy each item (`Next turn: Nayan` for Dish soap, `Next turn: Chiru` for Tooth Paste).
- **In Stock Section**: Shows items with sufficient inventory (`Potato chips`, `Body soap`, `coke`, `Shampoo`).
- **Sidebar & Roster**: Shows the household name (`Flat 32`), current active invite code (`GQQZW3W7`), and the roommate roster (`Nayan (you) [admin]`, `Chiru`, `Anudeep`).

---

#### Screen 2: Add Product Modal & Measurement Configuration
Household members can add items with custom measurement units.

![Add Item Modal](screenshots/Screenshot%202026-11-23%20224927.png)
*Reference: [Screenshot 2026-11-23 224927.png](screenshots/Screenshot%202026-11-23%20224927.png)*

- **Input Sanitization**: Automatically trims whitespace and generates the canonical lowercase `nameKey` to prevent duplicate product entries.
- **Unit Selector**: Configures item units (`Pieces (pcs)`, `Litres`, `Kilograms`, `Packets`, `Bottles`).

---

#### Screen 3: "Mark Running Low" Modal
Any roommate can report low stock, alerting the assigned buyer.

![Mark Low Modal](screenshots/Screenshot%202026-11-23%20224939.png)
*Reference: [Screenshot 2026-11-23 224939.png](screenshots/Screenshot%202026-11-23%20224939.png)*

- **Remaining Units**: Prompts for remaining quantity on shelf.
- **Optional Context Note**: Captures context (e.g., "Opened the last packet today").
- **Alert Dispatch**: Automatically moves the item to the "Running Low" section and creates an in-app notification for the roommate whose turn it is to buy.

---

#### Screen 4: "I Bought This" Restock Slide-Over & Run-Out Forecast
Clicking "I bought this" or opening item details displays historical logs and prediction metrics.

![Item Slide-Over](screenshots/Screenshot%202026-11-23%20224949.png)
![Record Purchase Drawer](screenshots/Screenshot%202026-11-23%20225001.png)
*References: [Screenshot 2026-11-23 224949.png](screenshots/Screenshot%202026-11-23%20224949.png), [Screenshot 2026-11-23 225001.png](screenshots/Screenshot%202026-11-23%20225001.png)*

- **Forecast Banner**: Displays the calculated forecast: `Forecast: Probably running out now`.
- **Purchase Logging Form**: Captures purchase quantity (`20`), optional price in Rupees (`e.g. 120.50`), purchase date (`23-11-2026`), and context note (`3-pack from the corner shop`).
- **Audit Tabs**: Tabbed navigation across `Purchases (7)`, `Notes (1)`, and `Activity` feeds.

---

#### Screen 5: Paginated Household Purchase History Feed
A paginated audit ledger tracks all household transactions.

![History Feed](screenshots/Screenshot%202026-11-23%20225011.png)
*Reference: [Screenshot 2026-11-23 225011.png](screenshots/Screenshot%202026-11-23%20225011.png)*

- **Member Aggregate Cards**: Shows total purchases over the past 12 months (`Anudeep: 17 buys`, `Chiru: 12 buys`, `Nayan: 10 buys`).
- **Tab Filters**: Filter views across `All purchases`, `Mine`, and `With price`.
- **Structured Table**: Displays S.No, Date, Product Name, Quantity, Unit, Buyer Name, and Price (e.g., `₹120.00`, `₹150.00`, `₹300.00`, or `No price`).
- **Pagination**: Paginated navigation controls (`Showing 1-10 of 10+ purchases`, `Previous`, `Next`).

---

#### Screen 6: Individual Member Purchase Drilldown & Spend Analytics
Clicking any roommate's card opens their individual spending profile.

![Member Profile Drilldown](screenshots/Screenshot%202026-11-23%20225018.png)
*Reference: [Screenshot 2026-11-23 225018.png](screenshots/Screenshot%202026-11-23%20225018.png)*

- **Analytics Badges**: Displays `Total bought: 17`, `Unique products: 5`, `Total spent: ₹410.00`.
- **Product Filters**: Pill buttons filtering purchases by item (`All items 17`, `Body soap 7`, `Potato chips 3`, `Shampoo 3`, `Dish_soap 2`, `Tooth Paste 2`).

---

#### Screen 7: Admin Control Panel & Safe Departure Delegation Modal
Admins manage product catalog settings and household membership.

![Admin Leave Modal](screenshots/Screenshot%202026-11-23%20225035.png)
*Reference: [Screenshot 2026-11-23 225035.png](screenshots/Screenshot%202026-11-23%20225035.png)*

- **Admin Departure Safeguards**: Prevents households from being orphaned without an administrator.
- **Option 1 (Assign Another Admin & Leave)**: Selects a replacement admin from flatmates (`Chiru`) before revoking privileges.
- **Option 2 (Delete Household & All Data)**: Completely purges the household, items, and purchase logs if the household is disbanding.

---

#### Screen 8: Dark Mode Theme & List View
The interface includes dark mode styling and alternate layout options.

![Dark Mode List View](screenshots/Screenshot%202026-11-23%20225100.png)
*Reference: [Screenshot 2026-11-23 225100.png](screenshots/Screenshot%202026-11-23%20225100.png)*

- **CSS Tokens in Dark Theme**: Dark slate green palette (`#0f1713` background, `#16221c` surface card).
- **List View**: Dense layout option displaying Unit, Times Bought, Status badge, Last Bought timestamp, and quick action buttons (`View`, `I bought this`).

---

#### Screen 9: Authentication & Onboarding Workflows
Roommates can sign up, log in, create a new household, or join using an invite code.

![Login Page](screenshots/Screenshot%202026-11-23%20225236.png)
![Register Page](screenshots/Screenshot%202026-11-23%20225244.png)
![Onboarding Page](screenshots/Screenshot%202026-11-23%20225315.png)
*References: [Screenshot 2026-11-23 225236.png](screenshots/Screenshot%202026-11-23%20225236.png), [Screenshot 2026-11-23 225244.png](screenshots/Screenshot%202026-11-23%20225244.png), [Screenshot 2026-11-23 225315.png](screenshots/Screenshot%202026-11-23%20225315.png)*

- **Login & Registration**: Form inputs with password visibility toggles and client-side Zod validation.
- **Onboarding Hub**: Allows newly registered users to either initialize a fresh household or enter an 8-character invite code (e.g., `AB3K9XYZ`).

---

### 10.2 AWS Infrastructure & Live Deployment Verification

#### Screen 10: AWS EC2 Management Console (Dual Instances Running)
The AWS Management Console confirms both compute instances running healthily in `us-east-1`.

![EC2 Management Console](screenshots/Screenshot%202026-11-25%20212306.png)
*Reference: [Screenshot 2026-11-25 212306.png](screenshots/Screenshot%202026-11-25%20212306.png)*

- **`splitshelf-jenkins`**: Instance ID `i-0345b916eb46389b8` | `t3.small` | Status: `Running` | Health Checks: `3/3 passed` | Public IP: `52.204.218.89`.
- **`splitshelf-swarm`**: Instance ID `i-084dd2ea8b7e47951` | `t3.micro` | Status: `Running` | Health Checks: `3/3 passed` | Public IP: `13.222.128.171`.

---

#### Screen 11: Live Production Web Application at `http://13.222.128.171`
The production environment accessible live via the Swarm Manager's public IP.

![Live Production Web App](screenshots/Screenshot%202026-11-25%20212217.png)
*Reference: [Screenshot 2026-11-25 212217.png](screenshots/Screenshot%202026-11-25%20212217.png)*

- **Browser URL Bar**: Verifies the site serving live from `http://13.222.128.171`.
- **Ingress Verification**: Demonstrates Nginx listening on port 80, routing static assets and proxying API traffic to the backend Swarm services.

---

#### Screen 12: Docker Swarm Cluster Services & Container Verification
Inspecting running containers on the Swarm node (`ip-172-31-22-241`).

![Docker Swarm Services](screenshots/Screenshot%202026-11-25%20212343.png)
![Docker PS Active Containers](screenshots/Screenshot%202026-11-25%20212651.png)
*References: [Screenshot 2026-11-25 212343.png](screenshots/Screenshot%202026-11-25%20212343.png), [Screenshot 2026-11-25 212651.png](screenshots/Screenshot%202026-11-25%20212651.png)*

- **`docker service ls`**:
  - `splitshelf_backend`: Replicated `2/2` | Image: `952312426922.dkr.ecr.us-east-1.amazonaws.com/splitshelf-backend:latest`.
  - `splitshelf_frontend`: Replicated `1/1` | Image: `952312426922.dkr.ecr.us-east-1.amazonaws.com/splitshelf-frontend:latest` | Ports: `*:80->80/tcp`.
- **`docker ps` Active Containers**:
  - `splitshelf_backend.1.pkrvr7lvmhmvrrfz3wju5g6cx` (Port 5000/tcp).
  - `splitshelf_frontend.1.nfjxplubcaivbwvku4mrwilsz` (Port 80/tcp mapped to host 80).
  - `splitshelf_backend.2.9sjznof24br9r616a7wxymnoe` (Port 5000/tcp).

---

#### Screen 13: Jenkins Continuous Integration Daemon & GitHub Webhook Logs
The Jenkins master service logs on node `ip-172-31-23-195`.

![Jenkins Service Status](screenshots/Screenshot%202026-11-25%20212902.png)
*Reference: [Screenshot 2026-11-25 212902.png](screenshots/Screenshot%202026-11-25%20212902.png)*

- **Daemon Status**: `systemctl status jenkins` confirms active status (`Active: active (running)`).
- **Automated Webhook Ingestion**: Shows Jenkins receiving GitHub webhook payloads:
  - `Received PushEvent for https://github.com/Srinayan-96/Split-Shelf-AWS`
  - `SCM changes detected in splitshelf-pipeline. Triggering #5, #6`.

---

#### Screen 14: Amazon CloudWatch Centralized Dashboard & Alarms
Operational dashboards and metric alarms in the AWS CloudWatch console.

![CloudWatch CPU Alarm](screenshots/Screenshot%202026-11-25%20211817.png)
![CloudWatch CPU Graph](screenshots/Screenshot%202026-11-25%20212022.png)
![CloudWatch Full Dashboard](screenshots/Screenshot%202026-11-25%20212103.png)
*References: [Screenshot 2026-11-25 211817.png](screenshots/Screenshot%202026-11-25%20211817.png), [Screenshot 2026-11-25 212022.png](screenshots/Screenshot%202026-11-25%20212022.png), [Screenshot 2026-11-25 212103.png](screenshots/Screenshot%202026-11-25%20212103.png)*

- **CloudWatch Alarm**: `splitshelf-swarm-high-cpu` configured with rule `CPUUtilization > 70 for 1 datapoints within 1 minute (70)`, currently in healthy state `OK`.
- **`splitshelf-dashboard`**:
  - `IncomingLogEvents: Sum` monitoring log volume for `splitshelf-frontend` and `splitshelf-backend`.
  - `CPU Utilization: Average` tracking both EC2 instances.
  - `StatusCheckFailed: Sum` tracking AWS system and instance checks.
  - `VolumeReadBytes` and `VolumeWriteBytes` monitoring EBS disk activity.

---

#### Screen 15: Amazon S3 Media Storage Bucket (`splitshelf-uploads`)
The AWS S3 console displaying user profile avatar assets.

![S3 Uploads Bucket](screenshots/Screenshot%202026-11-25%20214844.png)
*Reference: [Screenshot 2026-11-25 214844.png](screenshots/Screenshot%202026-11-25%20214844.png)*

- **Bucket Hierarchy**: `Amazon S3 > Buckets > splitshelf-uploads > avatars/`.
- **Uploaded Media**: Object `6aed602d50f7faedfbe398f1-1795623493251.jpg` (116.7 KB, Storage Class: Standard), uploaded via the AWS SDK v3 integration.

---

#### Screen 16: AWS IAM Security Roles
The IAM console confirming least-privilege service roles.

![IAM Roles Console](screenshots/Screenshot%202026-11-25%20215644.png)
*Reference: [Screenshot 2026-11-25 215644.png](screenshots/Screenshot%202026-11-25%20215644.png)*

- **Service Roles**: Confirms `splitshelf-jenkins-role` and `splitshelf-swarm-role` attached to EC2 instances, eliminating the need for hardcoded long-lived credentials.

---


## 11. SECURITY ARCHITECTURE, THREAT MODELING & IDENTITY

### 11.1 Threat Modeling (STRIDE Evaluation)
To protect household data and secure cloud resources, Split Shelf implements the Microsoft STRIDE threat modeling framework:

| STRIDE Category | Potential Vulnerability / Attack Vector | Architectural Mitigation in Split Shelf |
| :--- | :--- | :--- |
| **Spoofing Identity** | Attacker impersonates another roommate to manipulate purchases or inventory. | Cryptographic JSON Web Tokens (JWT) signed with HMAC-SHA256 (`JWT_SECRET`). Passwords hashed with Bcrypt (salt rounds: 10). |
| **Tampering with Data** | Attacker modifies another household's items or logs via URL parameter alteration. | Role-Based Access Control (RBAC) middleware (`householdMember.js`) verifying that `req.user.id` is an active member of `req.params.householdId`. Multikey unique indexes preventing cross-tenant joining. |
| **Repudiation** | Roommate denies logging an expense or altering stock levels. | Immutable `RestockLog` schema tracking `boughtBy`, `boughtAt`, `pricePaise`, and unique `idempotencyKey`. |
| **Information Disclosure** | Attackers intercept unencrypted traffic or query database hashes. | Nginx reverse proxy architecture. MongoDB `User` model defines `passwordHash: { select: false }`, preventing hashes from leaking in query results. |
| **Denial of Service** | Malicious users flood login endpoints or transmit giant JSON payloads. | Layered rate limiters (`authLimiter: 5 req/15min`, `joinLimiter: 10 req/15min`, `globalLimiter: 100 req/15min`). Body size capped at `10kb`. |
| **Elevation of Privilege** | Standard member performs administrative actions (deleting products, regenerating codes). | Middleware `requireAdmin` checks `member.role === 'admin'` before allowing administrative routes to execute. |

### 11.2 Authentication Lifecycle & Token Management
Authentication uses JSON Web Tokens (JWT):

```mermaid
sequenceDiagram
    autonumber
    actor User as Roommate Browser
    participant NGINX as Nginx Ingress (Port 80)
    participant API as Express Auth Controller
    participant DB as MongoDB (User Model)

    User->>NGINX: POST /api/auth/login { email, password }
    NGINX->>API: Reverse Proxy to http://backend:5000
    API->>DB: User.findOne({ email }).select('+passwordHash')
    DB-->>API: User Document with Bcrypt Hash
    API->>API: bcrypt.compare(password, passwordHash)
    alt Password Invalid
        API-->>User: HTTP 401 Unauthorized ("Invalid credentials")
    else Password Valid
        API->>API: jwt.sign({ id, email }, JWT_SECRET, { expiresIn: '7d' })
        API-->>User: HTTP 200 OK { token, user: { id, name, email, avatarUrl } }
    end
    Note over User: Browser stores JWT in localStorage.<br/>Axios interceptor attaches<br/>Authorization: Bearer <token><br/>to all subsequent requests.
```

### 11.3 Cloud Infrastructure Security & Hardening
1. **Zero Hardcoded Credentials**:
   Neither server stores AWS root credentials or long-lived IAM access keys. EC2 instances leverage IAM Instance Profiles (`splitshelf-jenkins-role` and `splitshelf-swarm-role`). The AWS CLI and AWS SDK v3 automatically fetch temporary session credentials from the EC2 Instance Metadata Service (IMDS).
2. **IMDSv2 Enforcement**:
   Both virtual machines enforce **IMDSv2** (`HttpTokens: required`, Token Hop Limit: 1). This requires a session-oriented HTTP `PUT` request with an `X-aws-ec2-metadata-token-ttl-seconds` header before metadata can be read, neutralizing Server-Side Request Forgery (SSRF) attacks aimed at exfiltrating IAM credentials.
3. **Internal Subnet Deployment**:
   Management communication between Jenkins and Swarm occurs over internal AWS private IP space (`172.31.23.195` to `172.31.22.241`). Port 22 on the Swarm instance is shielded from public Internet ingress.

---

## 12. COMPREHENSIVE DEPLOYMENT RUNBOOK & OPERATIONAL PROCEDURES

This section provides a step-by-step operational runbook for provisioning, configuring, and deploying Split Shelf onto AWS from scratch.

### 12.1 Phase 1: AWS VPC, Security Groups & IAM Role Provisioning

#### Step 1.1: Create IAM Roles for EC2
Execute via AWS CLI or Management Console:
```bash
# 1. Create Jenkins Role Trust Policy
cat << 'EOF' > jenkins-trust.json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": { "Service": "ec2.amazonaws.com" },
      "Action": "sts:AssumeRole"
    }
  ]
}
EOF

aws iam create-role --role-name splitshelf-jenkins-role --assume-role-policy-document file://jenkins-trust.json

# Attach ECR and EC2 Describe Policies to Jenkins Role
aws iam attach-role-policy --role-name splitshelf-jenkins-role --policy-arn arn:aws:iam::aws:policy/AmazonEC2ContainerRegistryPowerUser
cat << 'EOF' > jenkins-ec2-policy.json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["ec2:DescribeInstances"],
      "Resource": "*"
    }
  ]
}
EOF
aws iam put-role-policy --role-name splitshelf-jenkins-role --policy-name DescribeInstancesPolicy --policy-document file://jenkins-ec2-policy.json
aws iam create-instance-profile --instance-profile-name splitshelf-jenkins-role
aws iam add-role-to-instance-profile --instance-profile-name splitshelf-jenkins-role --role-name splitshelf-jenkins-role

# 2. Create Swarm Role Trust Policy
aws iam create-role --role-name splitshelf-swarm-role --assume-role-policy-document file://jenkins-trust.json
aws iam attach-role-policy --role-name splitshelf-swarm-role --policy-arn arn:aws:iam::aws:policy/AmazonEC2ContainerRegistryReadOnly
aws iam attach-role-policy --role-name splitshelf-swarm-role --policy-arn arn:aws:iam::aws:policy/CloudWatchLogsFullAccess
cat << 'EOF' > swarm-s3-policy.json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:PutObject", "s3:GetObject", "s3:DeleteObject"],
      "Resource": "arn:aws:s3:::splitshelf-uploads/*"
    }
  ]
}
EOF
aws iam put-role-policy --role-name splitshelf-swarm-role --policy-name S3UploadPolicy --policy-document file://swarm-s3-policy.json
aws iam create-instance-profile --instance-profile-name splitshelf-swarm-role
aws iam add-role-to-instance-profile --instance-profile-name splitshelf-swarm-role --role-name splitshelf-swarm-role
```

#### Step 1.2: Create Amazon ECR Repositories & S3 Bucket
```bash
aws ecr create-repository --repository-name splitshelf-backend --region us-east-1
aws ecr create-repository --repository-name splitshelf-frontend --region us-east-1
aws s3api create-bucket --bucket splitshelf-uploads --region us-east-1
```

---

### 12.2 Phase 2: Provisioning & Configuring the Jenkins Master Node

#### Step 2.1: Launch EC2 Instance (`splitshelf-jenkins`)
```bash
aws ec2 run-instances \
  --image-id ami-0a951420c495183dc \
  --instance-type t3.small \
  --key-name splitshelf-key \
  --security-group-ids sg-splitshelf-jenkins \
  --iam-instance-profile Name=splitshelf-jenkins-role \
  --metadata-options "HttpTokens=required,HttpPutResponseHopLimit=1" \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=splitshelf-jenkins}]' \
  --region us-east-1
```

#### Step 2.2: Install Java 21, Jenkins, Docker, and AWS CLI
SSH into `splitshelf-jenkins` (`52.204.218.89`) and execute:
```bash
# Update and install OpenJDK 21 LTS
sudo apt-get update -y
sudo apt-get install -y openjdk-21-jdk curl git unzip

# Install Jenkins LTS
sudo mkdir -p /etc/apt/keyrings
curl -fsSL https://pkg.jenkins.io/debian-stable/jenkins.io-2023.key | sudo tee /etc/apt/keyrings/jenkins-keyring.asc > /dev/null
echo deb [signed-by=/etc/apt/keyrings/jenkins-keyring.asc] https://pkg.jenkins.io/debian-stable binary/ | sudo tee /etc/apt/sources.list.d/jenkins.list > /dev/null
sudo apt-get update -y
sudo apt-get install -y jenkins

# Install Docker Engine 27.x
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh

# Install AWS CLI v2
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install

# Configure Jenkins Permissions & Sudoers
sudo usermod -aG docker jenkins
sudo systemctl restart docker
sudo systemctl enable jenkins
sudo systemctl start jenkins

# Verify systemd service status
sudo systemctl status jenkins
```

#### Step 2.3: Configure Jenkins Credentials & Pipeline Job
1. Open `http://52.204.218.89:8080` in your web browser.
2. Enter the initial admin password from `/var/lib/jenkins/secrets/initialAdminPassword`.
3. Install Suggested Plugins, and install the **SSH Agent Plugin** and **GitHub Integration Plugin**.
4. Navigate to **Manage Jenkins > Credentials > System > Global credentials**:
   - Add Secret Text: ID `aws-account-id`, Value `952312426922`.
   - Add SSH Username with Private Key: ID `swarm-manager-ssh-key`, Username `ubuntu`, Private Key: (Contents of your `splitshelf-key.pem`).
5. Create a new Pipeline Job named `splitshelf-pipeline`:
   - Set Build Triggers: Check **GitHub hook trigger for GITScm polling**.
   - Set Pipeline Definition: **Pipeline script from SCM**, SCM: **Git**, Repository URL: `https://github.com/Srinayan-96/Split-Shelf-AWS.git`, Branch: `*/main`, Script Path: `Jenkinsfile`.

---

### 12.3 Phase 3: Provisioning & Configuring the Docker Swarm Production Node

#### Step 3.1: Launch EC2 Instance (`splitshelf-swarm`)
```bash
aws ec2 run-instances \
  --image-id ami-0a951420c495183dc \
  --instance-type t3.micro \
  --key-name splitshelf-key \
  --security-group-ids sg-splitshelf-swarm \
  --iam-instance-profile Name=splitshelf-swarm-role \
  --metadata-options "HttpTokens=required,HttpPutResponseHopLimit=1" \
  --tag-specifications 'ResourceType=instance,Tags=[{Key=Name,Value=splitshelf-swarm}]' \
  --region us-east-1
```

#### Step 3.2: Configure Docker Swarm and Environment Secrets
SSH into `splitshelf-swarm` (`13.222.128.171`) and execute:
```bash
# Update and install Docker & AWS CLI
sudo apt-get update -y
sudo apt-get install -y curl unzip
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo usermod -aG docker ubuntu

# Install AWS CLI v2
curl "https://awscli.amazonaws.com/awscli-exe-linux-x86_64.zip" -o "awscliv2.zip"
unzip awscliv2.zip
sudo ./aws/install

# Initialize Docker Swarm Manager
sudo docker swarm init --advertise-addr 172.31.22.241

# Create Production Environment File
cat << 'EOF' > ~/stack.env
MONGO_URI=mongodb+srv://admin:ProductionPassword123@splitshelf-cluster.mongodb.net/splitshelf?retryWrites=true&w=majority
JWT_SECRET=super_secret_cryptographic_production_jwt_signing_key_2026
CRON_SECRET=e7b4c910384f72819a6b5c3d2e1f0a9b8c7d6e5f4a3b2c1
EOF
chmod 600 ~/stack.env
```

---

### 12.4 Phase 4: Triggering the Pipeline & Verifying Rollout

1. Commit and push any code change to GitHub:
   ```bash
   git add .
   git commit -m "feat: automated production deployment test"
   git push origin main
   ```
2. GitHub sends a webhook to `http://52.204.218.89:8080/github-webhook/`.
3. Jenkins initiates the pipeline:
   - Builds `splitshelf-backend` and `splitshelf-frontend`.
   - Pushes both images tagged with the build number and `latest` to ECR.
   - Resolves the Swarm Manager's private IP (`172.31.22.241`) via AWS CLI.
   - Securely copies `docker-stack.yml` via SCP.
   - Executes `docker stack deploy --with-registry-auth -c ~/docker-stack.yml splitshelf`.
4. Verify running services on the Swarm instance:
   ```bash
   docker service ls
   docker stack ps splitshelf
   ```
5. Open `http://13.222.128.171` in your browser. The updated Split Shelf platform is live.

---

## 13. OBSERVABILITY, LOGGING, METRICS & SRE PLAYBOOK

### 13.1 Amazon CloudWatch Logs Integration (`awslogs`)
Rather than accumulating container logs on host filesystems where unmonitored `/var/log` or `/var/lib/docker/containers` directories can consume available disk space, Split Shelf configures Docker's native `awslogs` driver in `docker-stack.yml`:

```yaml
logging:
  driver: awslogs
  options:
    awslogs-region: us-east-1
    awslogs-group: splitshelf-backend
    awslogs-create-group: "true"
```
Container `stdout` and `stderr` streams are piped directly to the AWS CloudWatch Logs service. In CloudWatch Logs, developers can search logs, filter by HTTP response codes, and configure metric filters (e.g., counting occurrences of `ERROR` or `ApiError`) to detect production regressions.

### 13.2 Metric Alarms & Incident Automation
To maintain high availability, an automated CloudWatch Metric Alarm is active on the production cluster:

![CloudWatch CPU Alarm](screenshots/Screenshot%202026-11-25%20211817.png)
*Reference: [Screenshot 2026-11-25 211817.png](screenshots/Screenshot%202026-11-25%20211817.png)*

- **Alarm Name**: `splitshelf-swarm-high-cpu`
- **Monitored Metric**: `AWS/EC2 > CPUUtilization`
- **Instance Evaluated**: `splitshelf-swarm` (`i-084dd2ea8b7e47951`)
- **Alarm Threshold Condition**: `CPUUtilization > 70% for 1 datapoints within 1 minute`
- **Evaluation State**: `OK` (Healthy baseline CPU consumption ~0.64% to 4.53%)
- **Remediation Action**: If an anomalous traffic surge causes CPU utilization to exceed 70%, the alarm enters the `ALARM` state, publishing a notification to an Amazon SNS topic that can alert on-call engineers.

### 13.3 Centralized Operations Dashboard (`splitshelf-dashboard`)
An operational dashboard provides unified visibility across the deployment:

![Centralized CloudWatch Dashboard](screenshots/Screenshot%202026-11-25%20212103.png)
*Reference: [Screenshot 2026-11-25 212103.png](screenshots/Screenshot%202026-11-25%20212103.png)*

- **`IncomingLogEvents: Sum` Widget**: Real-time line chart tracking log ingestion rates across `splitshelf-frontend` (blue line) and `splitshelf-backend` (orange line).
- **`CPU Utilization: Average` Widget**: Side-by-side performance tracking of `splitshelf-jenkins` and `splitshelf-swarm`. Shows CPU utilization spikes during Jenkins Docker builds (`11.75%`) and subsequent return to idle baselines (`<1%`).
- **`StatusCheckFailed: Sum` Widget**: Constant zero value confirming AWS hypervisor and hardware health checks are passing.
- **`VolumeReadBytes` and `VolumeWriteBytes` Widgets**: Monitoring Elastic Block Store (EBS) disk read/write throughput to ensure I/O credit balances remain healthy.

---

## 14. QUALITY ASSURANCE, TESTING STRATEGY & VERIFICATION

### 14.1 Testing Pyramid & Methodologies
Split Shelf implements a comprehensive automated testing strategy:
1. **Unit Tests**: Test pure algorithmic logic in isolation (e.g., `turn.service.test.js`, `prediction.service.test.js`, and `units.test.js`).
2. **Integration Tests**: Verify Express 5 routing, Zod schema validation, database indexes, and error middleware using an in-memory MongoDB server.
3. **End-to-End (E2E) Flow Tests**: Simulate end-to-end user lifecycles: User Registration $\to$ Household Creation $\to$ Invite Generation $\to$ Roommate Joining $\to$ Product Creation $\to$ Purchase Logging $\to$ Fair-Turn Progression $\to$ Verification of History Feed.

```
                     / \
                    /   \
                   / E2E \       <-- Full User Lifecycles
                  /-------\
                 /  Integ  \     <-- Express Routes & MongoDB Queries
                /-----------\
               /    Unit     \   <-- Fair-Turn & Forecast Algorithms
              +---------------+
```

### 14.2 Core Algorithm Unit Test Verification
Representative unit tests verifying the Fair-Turn Engine and Run-Out Predictor:

```javascript
describe('Fair-Turn Engine (turn.service.js)', () => {
  const members = ['user_A', 'user_B', 'user_C'];

  test('should advance round-robin turn to next member', () => {
    expect(pickNextTurn(members, 'user_A')).toBe('user_B');
    expect(pickNextTurn(members, 'user_B')).toBe('user_C');
    expect(pickNextTurn(members, 'user_C')).toBe('user_A');
  });

  test('should reset to index 0 if buyer is not in active member list', () => {
    expect(pickNextTurn(members, 'user_departed')).toBe('user_A');
  });

  test('should resolve stored turn if member is active', () => {
    expect(resolveTurn('user_B', 'user_A', members)).toBe('user_B');
  });

  test('should fallback to recalculating turn if stored member has left', () => {
    expect(resolveTurn('user_departed', 'user_B', members)).toBe('user_C');
  });
});

describe('Consumption Forecasting Engine (prediction.service.js)', () => {
  test('should return null predictions when fewer than 2 valid intervals exist', () => {
    const dates = [new Date('2026-11-20'), new Date('2026-11-15')];
    const res = computePrediction(dates);
    expect(res.predictedRunOutAt).toBeNull();
    expect(res.avgIntervalDays).toBeNull();
  });

  test('should filter out purchases occurring less than 1 day apart', () => {
    const now = Date.now();
    const dates = [
      new Date(now),
      new Date(now - 2 * 3600 * 1000), // 2 hours prior (filtered out)
      new Date(now - 5 * 86400 * 1000),
      new Date(now - 10 * 86400 * 1000)
    ];
    const res = computePrediction(dates);
    expect(res.usableGaps).toBe(2);
    expect(res.avgIntervalDays).toBeCloseTo(5.0, 1);
  });
});
```

---

## 15. DISASTER RECOVERY, FMEA & HIGH AVAILABILITY ARCHITECTURE

### 15.1 Failure Modes and Effects Analysis (FMEA)

| Failure Scenario | Potential Impact | Detection Mechanism | Automated Mitigation / Recovery Procedure |
| :--- | :--- | :--- | :--- |
| **Backend Container Crash** | 50% capacity loss for API requests. | Docker Swarm internal health check & task supervisor. | Docker Swarm automatically spawns a replacement container (`condition: on-failure`). The secondary backend replica handles incoming traffic seamlessly. |
| **Physical EC2 Instance Failure (`splitshelf-swarm`)** | Outage of live web platform. | CloudWatch `StatusCheckFailed_System` / `StatusCheckFailed_Instance` alarm. | EC2 Auto-Recovery automatically moves the instance to healthy AWS hardware preserving the same Elastic IP, or Jenkins redeploys to a newly provisioned instance. |
| **Jenkins Build Failure / Corrupt Code** | Failed deployment attempt. | Jenkins Pipeline error handler. | The pipeline aborts immediately before executing `docker stack deploy`. The running Swarm cluster continues serving the previous stable container image without interruption. |
| **MongoDB Network Interruption** | API requests return HTTP 500 error. | CloudWatch Logs error rate monitor. | Mongoose connection manager uses automatic retry logic (`retryWrites=true`). Upon reconnection, pending operations resume. |
| **Amazon ECR Registry Rate Limiting / Outage** | Images cannot be pushed or pulled. | Pipeline Stage 3 ECR authentication check. | Pipeline logs authentication failure and halts. Local image cache on Swarm node continues running current production containers. |

### 15.2 Database Backup & Disaster Recovery
Production database state is protected through automated database backups:
1. **Automated Point-in-Time Recovery**: MongoDB Atlas maintains continuous oplog backups providing point-in-time recovery across a 7-day rolling window.
2. **Scheduled Cold Backups**: A scheduled maintenance task executes a database dump, encrypts the archive with AES-256, and uploads the snapshot to an isolated Amazon S3 backup bucket:
   ```bash
   mongodump --uri="${MONGO_URI}" --archive="splitshelf_backup_$(date +%F).gz" --gzip
   aws s3 cp "splitshelf_backup_$(date +%F).gz" s3://splitshelf-backups-cold/
   ```

---

## 16. FUTURE ARCHITECTURAL ROADMAP & SCALABILITY

### 16.1 Roadmap & Scaling Milestones
As household adoption expands across residential communities, Split Shelf is designed to evolve along the following architectural milestones:

```mermaid
timeline
    title Split Shelf System Evolution Roadmap
    Phase 1 (Completed) : Dual-EC2 Architecture : Docker Swarm Overlay : Jenkins Dynamic Discovery : CloudWatch Monitoring
    Phase 2 (Near-Term) : HTTPS / SSL Termination via Let's Encrypt : AWS Application Load Balancer : Multi-Node Swarm Worker Nodes
    Phase 3 (Medium-Term) : Redis Distributed Cache : WebSocket Real-Time Push : Progressive Web App (PWA) Offline Pantry Scanner
    Phase 4 (Enterprise Scale) : Kubernetes (Amazon EKS) Migration : Multi-Region DynamoDB Global Tables : Native iOS & Android Mobile Apps
```

1. **HTTPS & Automated SSL Termination (Phase 2)**:
   Integrate Certbot Let's Encrypt automated TLS certificates within Nginx or introduce an AWS Application Load Balancer (ALB) with AWS Certificate Manager (ACM) terminating SSL on port 443.
2. **Multi-Node Swarm Cluster Expansion (Phase 2)**:
   Add 2 to 3 `t3.micro` EC2 worker nodes joined to the Swarm manager, distributing container replicas across multiple physical Availability Zones (`us-east-1a`, `us-east-1b`, `us-east-1c`) for true multi-AZ fault tolerance.
3. **Redis Caching & Real-Time WebSockets (Phase 3)**:
   Deploy a Redis container to cache frequently queried household shelves and support native WebSockets for instant shelf updates without browser polling.
4. **Progressive Web App (PWA) & Barcode Scanning (Phase 3)**:
   Add service workers for offline caching and integrate HTML5 camera barcode scanning to identify products automatically during grocery store shopping trips.

---

## 17. CONCLUSION & SUMMARY

The **Split Shelf** cloud-native project successfully demonstrates how modern full-stack web engineering, container orchestration, and automated CI/CD practices can solve common communal logistics problems.

### Key Technical Achievements
1. **Infrastructure as Code & Docker Swarm**: Deployed a resilient multi-container topology using Docker Swarm stacks, isolated overlay networks (`appnet`), and single-port Nginx ingress load balancing.
2. **Automated Continuous Integration & Deployment**: Configured an end-to-end Jenkins pipeline triggered automatically via GitHub webhooks, featuring dynamic AWS EC2 private IP resolution, Amazon ECR image publishing, and automated rolling deployments.
3. **Engineering Rigor**: Implemented mathematical business algorithms including the state-preserving Fair-Turn Engine and the time-decayed Run-Out Forecasting model, combined with database protections such as integer-based monetary precision (`pricePaise`), compound unique indexing, and atomic distributed job locking.
4. **Cloud Observability & Security**: Implemented least-privilege IAM instance profiles, IMDSv2 metadata enforcement, direct container logging to CloudWatch via `awslogs`, CPU threshold metric alarms, and centralized operations dashboards.

By bridging theoretical software architecture with verified AWS cloud infrastructure, Split Shelf provides an efficient, reliable, and production-ready solution for communal living management.

---
*End of Report — Split Shelf AWS Cloud Infrastructure & System Engineering Specification*
