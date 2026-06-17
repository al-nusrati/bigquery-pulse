# ⚡ BigQuery Pulse

> A premium, interactive web application to track Google Cloud BigQuery release notes and instantly share updates to X (Twitter) using beautiful, custom-styled layouts.

---

## 🚀 Key Features

* **Live Feed Fetcher & Parser:** Automatically pulls Google Cloud's official BigQuery Atom release feed and parses sub-entries (Features, Announcements, Issues, Deprecations) into clean, individual visual cards.
* **Smart Local Cache:** Server-side in-memory cache prevents rate-limiting and boosts performance by caching feed results for 5 minutes.
* **Premium UX/UI Design:** Beautiful dark-theme (with togglable light mode) dashboard utilizing glassmorphism, responsive grid layouts, and custom badges.
* **Interactive Filtering:** Live search input coupled with category tags filter updates instantly with zero-latency page transitions.
* **Smart X Composer:** Select any card to auto-populate an X/Twitter sharing composer. Includes:
  * **Dynamic Length Calculation:** Custom counter that respects Twitter's **23-character wrapper logic** for links.
  * **Quick Tag Inserter:** One-click shortcuts for adding hashtags like `#BigQuery`, `#GoogleCloud`, `#GenAI`, and `#DataAnalytics`.
  * **One-Click Share:** Opens Twitter's official web share intent with the pre-formatted draft.

---

## 🛠️ Technology Stack

* **Backend:** Python Flask
* **Frontend:** Plain Vanilla HTML5, Vanilla JS (ES6+), and CSS3 (featuring responsive flex/grid layouts and CSS Variables)
* **Libraries:** `requests` for robust XML retrieval, and Python's native `xml.etree.ElementTree` for secure XML parsing.

---

## 📂 Project Structure

```text
bigquery-pulse/
│
├── app.py                  # Flask application server (caching, parsing, endpoints)
├── requirements.txt        # Backend dependencies
├── .gitignore              # Git patterns to exclude (venv, pycache, etc.)
│
├── templates/
│   └── index.html          # Main HTML structure and SVGs
│
└── static/
    ├── css/
    │   └── style.css       # CSS custom properties, glassmorphism, & animations
    └── js/
        └── main.js         # State management, UI filtering, & share composers
```

---

## ⚙️ Quick Start

### Prerequisites
* Python 3.10+
* Git

### Installation & Local Run

1. **Clone the repository:**
   ```bash
   git clone https://github.com/al-nusrati/bigquery-pulse.git
   cd bigquery-pulse
   ```

2. **Set up a virtual environment:**
   ```bash
   python -m venv venv
   ```

3. **Activate the environment:**
   * **Windows (PowerShell):**
     ```powershell
     .\venv\Scripts\Activate.ps1
     ```
   * **Windows (CMD):**
     ```cmd
     .\venv\Scripts\activate.bat
     ```
   * **Linux/macOS:**
     ```bash
     source venv/bin/activate
     ```

4. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

5. **Run the Flask application:**
   ```bash
   python app.py
   ```

6. Open your browser and navigate to **[http://localhost:5000](http://localhost:5000)**.

---

## 🏗️ Architecture Flow

```mermaid
graph TD
    A[Google Cloud Feed XML] -->|Parsed & Cached| B(Flask Backend)
    B -->|API: /api/release-notes| C[Client main.js]
    B -->|Serves UI| D[Client index.html]
    C -->|Dynamic Rendering| D
    D -->|Styles & Animations| E[static/css/style.css]
    C -->|X Web Intent| F[X / Twitter Platform]
```

---

## 📄 License
This project is open-sourced under the MIT License.
