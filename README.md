# 📊 OpsPulse — Data Analytics Dashboard

### RE:WIND 2026 Hackathon | Team ApexMind

OpsPulse is a Node.js-based log analytics and system monitoring dashboard designed to transform raw server access logs into meaningful operational insights. It helps identify unusual traffic patterns, monitor system health, analyze endpoint performance, and prioritize incidents through an interactive dashboard.

---

## 📌 Table of Contents

1. [Project Overview](#-project-overview)
2. [Key Features](#-key-features)
3. [Project Structure](#-project-structure)
4. [Technology Stack](#-technology-stack)
5. [Installation and Setup](#️-installation-and-setup)
6. [Testing and Validation](#-testing-and-validation)
7. [How OpsPulse Works](#-how-opspulse-works)
8. [Understanding the Dashboard](#-understanding-the-dashboard)
9. [Technical Notes](#️-technical-notes)
10. [Future Enhancements](#-future-enhancements)
11. [Team ApexMind](#-team-apexmind)

---

## 🎯 Project Overview

Modern web applications generate large volumes of server access logs. Understanding these logs manually can be time-consuming and makes it difficult to identify performance issues and unusual activities.

**OpsPulse** addresses this challenge by processing server access logs and presenting important information through an interactive analytics dashboard.

The application helps users understand:

- What is happening in the system?
- Where are errors and performance issues occurring?
- Are there unusual traffic patterns?
- How healthy is the system?
- Which incidents should be investigated first?
- What actions should be considered?

---

## 🚀 Key Features

### 1. Log Analytics
- Processes server access logs.
- Extracts request methods, routes, status codes, timestamps, and response latency.
- Filters bot and crawler traffic.
- Tracks rejected log entries.

### 2. System Health Score
- Provides an overall system health indicator.
- Uses error rate, response latency, and detected anomalies.
- Helps identify potential system performance concerns.

### 3. Smart Incident Center
- Detects unusual traffic patterns.
- Identifies endpoints with server errors.
- Displays incident severity.
- Provides recommended investigation actions.

### 4. Route Performance Insights
- Groups requests by normalized endpoint.
- Displays request counts and server errors.
- Calculates route-level error rates.
- Provides p95 latency insights.

### 5. Incident Priority Score
- Assigns priority scores to detected incidents.
- Helps determine which issues require attention first.
- Uses transparent, rule-based calculations.

### 6. Executive Briefing
- Summarizes important system metrics.
- Highlights critical incidents.
- Presents key operational insights in a concise format.

### 7. CSV Export
- Exports analytics data for further analysis.
- Supports reporting and external data processing.

---

## 📂 Project Structure

```text
OpsPulse/
│
├── server.js
├── package.json
├── package-lock.json
├── README.md
├── REPORT.md
├── METRICS_SPEC.md
│
├── src/
│   ├── parse.js
│   ├── metrics.js
│   └── ingest.js
│
├── public/
│   ├── index.html
│   ├── app.js
│   └── style.css
│
├── data/
│   └── sample.log
│
└── tests/
    └── opspulse.test.js
```

### Directory Description

| File / Folder | Description |
|---|---|
| `server.js` | Main application server |
| `package.json` | Project dependencies and scripts |
| `package-lock.json` | Dependency version information |
| `README.md` | Project documentation |
| `REPORT.md` | RE:WIND hackathon project report |
| `METRICS_SPEC.md` | Metric definitions and specifications |
| `src/parse.js` | Parses and validates log entries |
| `src/metrics.js` | Calculates analytics and performance metrics |
| `src/ingest.js` | Handles log ingestion and streaming |
| `public/index.html` | Dashboard page structure |
| `public/app.js` | Dashboard functionality and data rendering |
| `public/style.css` | Dashboard styling |
| `data/sample.log` | Sample server access-log dataset |
| `tests/opspulse.test.js` | Automated regression test cases |

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| JavaScript | Application logic |
| Node.js | JavaScript runtime |
| Express.js | Backend server |
| HTML5 | Dashboard structure |
| CSS3 | Dashboard styling |
| JavaScript (Frontend) | Interactive dashboard |
| Node.js Test Runner | Automated testing |
| CSV | Analytics data export |

---

## ⚙️ Installation and Setup

### Prerequisites

Before running OpsPulse, make sure you have installed:

- Node.js
- npm (Node Package Manager)
- Git (optional, for cloning the repository)

### Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

### Step 2: Navigate to the Project Directory

Use the actual project directory containing `package.json`.

```bash
cd OpsPulse-fixed/04-opspulse
```

### Step 3: Install Dependencies

```bash
npm install
```

### Step 4: Run Automated Tests

```bash
npm test
```

### Step 5: Start the Application

```bash
npm start
```

### Step 6: Open the Dashboard

Once the server starts successfully, open your browser and visit:

**http://localhost:4104**

### Windows PowerShell Users

If PowerShell blocks the npm command, use:

```powershell
npm.cmd install
npm.cmd test
npm.cmd start
```

---

## 🧪 Testing and Validation

OpsPulse includes **10 automated regression tests** to verify the correctness of its core functionality.

### Test Coverage

| No. | Test Case |
|---:|---|
| 01 | Quoted user-agent parsing |
| 02 | Numeric timezone offset conversion |
| 03 | Case-insensitive and repeatable bot detection |
| 04 | Nearest-rank percentile calculation |
| 05 | UTC-based hourly grouping |
| 06 | Route normalization and query-string removal |
| 07 | HTTP 500 and above error detection |
| 08 | Missing hourly bucket generation |
| 09 | Anomaly detection using the six preceding hours |
| 10 | Stream ingestion across chunk boundaries and per-upload counts |

### Run Tests

```bash
npm test
```

### Verified Test Result

```text
Tests:    10
Passed:   10
Failed:   0
```

All 10 automated regression tests passed in the recorded test run.

---

## 🔄 How OpsPulse Works

The application follows this processing workflow:

```text
       Server Access Logs
                |
                v
          Log Ingestion
                |
                v
           Log Parsing
                |
                v
           Bot Filtering
                |
                v
        Metrics Calculation
                |
                v
         Anomaly Detection
                |
                v
         Incident Analysis
                |
                v
       Interactive Dashboard
                |
                v
         Actionable Insights
```

### Workflow Explanation

1. **Server Access Logs:** The application receives raw server access-log data.
2. **Log Ingestion:** Log entries are read and processed, including streaming input.
3. **Log Parsing:** Relevant information is extracted from each valid log entry.
4. **Bot Filtering:** Bot and crawler requests are identified and excluded from analytics.
5. **Metrics Calculation:** Request counts, error rates, p95 latency, and route metrics are calculated.
6. **Anomaly Detection:** Unusual traffic patterns are identified using statistical rules.
7. **Incident Analysis:** Detected issues are categorized and prioritized.
8. **Interactive Dashboard:** Results are displayed through visual analytics and operational summaries.
9. **Actionable Insights:** Users can understand the issues and decide what to investigate.

---

## 📈 Understanding the Dashboard

OpsPulse goes beyond displaying basic server statistics by combining log analytics, system health monitoring, explainable incident detection, endpoint-level performance analysis, and incident prioritization.

| Dashboard Component | What It Shows |
|---|---|
| System Health Score | Overall system health indicator |
| Smart Incident Center | Detected incidents and recommended actions |
| Route Performance Insights | Endpoint-level performance and error information |
| Incident Priority Score | Relative priority of detected incidents |
| Executive Briefing | Summary of important operational information |
| CSV Export | Downloadable analytics data |

---

## 💡 What Makes OpsPulse Different?

Traditional log monitoring tools often focus on displaying raw metrics.

OpsPulse aims to make those metrics easier to understand and act upon.

It helps users move from simply viewing server statistics to understanding:

- **What happened?** — Understand traffic and error patterns.
- **Where did it happen?** — Identify affected routes and endpoints.
- **How serious is it?** — Review system health and incident severity.
- **What should be investigated first?** — Use incident priority scores.
- **What action can be taken?** — Review recommended investigation steps.

---

## ⚠️ Technical Notes

- The System Health Score and Incident Priority Score use transparent, rule-based calculations.
- Incident detection uses predefined thresholds and statistical anomaly detection.
- These features do not represent predictions from a trained machine-learning model.
- Hourly analytics are calculated using UTC.
- Bot traffic is excluded from the relevant analytics calculations.
- The project uses the sample access-log dataset for demonstration and testing.

---

## 🔮 Future Enhancements

The following features can be considered for future development:

1. **Real-Time Log Monitoring** — Continuously process incoming server logs.
2. **Machine Learning-Based Anomaly Detection** — Explore advanced techniques for identifying unusual traffic patterns.
3. **Historical Incident Tracking** — Maintain records of previously detected incidents.
4. **Customizable Alert Thresholds** — Allow users to configure incident detection limits.
5. **Database Integration** — Store historical analytics and incident information.
6. **User Authentication** — Introduce secure user access.
7. **Role-Based Access Control** — Provide different permissions for different user roles.

---

## 👥 Team ApexMind

**Hackathon:** RE:WIND – The Hackathon You Didn't Build  
**Year:** 2026  
**Assigned Track:** OpsPulse – Data Analytics

### Team Members

| No. | Name |
|---:|---|
| 01 | Divija Sri Naidu Maddala |
| 02 | Aarzoo Singh |
| 03 | Ruchika Bende |

---

<p align="center">
  <strong>OpsPulse — Turning Server Logs into Actionable Insights.</strong>
  <br>
  Built with Team ApexMind for RE:WIND 2026.
</p>
