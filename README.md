# 🚌 Bus Fare Calculator

This project implements a web-based Bus Fare Calculator system designed to help users quickly find the distance and transportation costs (for both AC and Non-AC buses) between two specified bus stops in Dhaka, Bangladesh.

## ✨ Features

* **User-Friendly Interface:** A clean, formal, and intuitive design for a smooth user experience.
* **Two-Page Flow:**
    * A welcoming landing page with a "Get Started" button.
    * A dedicated calculation page for fare inquiries.
* **Autocomplete Stop Selection:** Users can type in partial stop names, and the system will provide real-time suggestions, improving accuracy and speed.
* **Dynamic Destination Filtering:** After selecting an origin stop, the destination suggestions are dynamically filtered to show only stops reachable from the chosen origin on a common bus route. This prevents users from selecting unreachable destinations.
* **Distance Calculation:** Displays the distance between the selected origin and destination.
* **AC/Non-AC Fare Options:** After viewing the distance, users can explicitly select "AC Bus" or "Non-AC Bus" to see the respective calculated fare.
* **Robust Data Handling:** Processes bus fare data extracted from official sources.
* **Error Handling:** Provides clear messages for invalid inputs or routes not found.

## 💻 Technologies Used

* **Backend:** Python 3.x (Flask Framework)
* **Frontend:** HTML5, CSS3, JavaScript
* **Data Processing:** Pandas (Python library for data manipulation)
* **PDF Text Extraction (Initial Stage):** PyMuPDF (Python library)
* **Development Environment:** Visual Studio Code, PowerShell, Git

## 🚀 Getting Started

Follow these instructions to set up and run the project on your local Windows machine.

### **Prerequisites**

* **Python 3.8+:** Download and install from [python.org](https://www.python.org/downloads/). Ensure you check "Add Python to PATH" during installation.
* **Git:** Download and install from [git-scm.com/downloads](https://git-scm.com/downloads/).
* **Visual Studio Code (VS Code):** Download and install from [code.visualstudio.com](https://code.visualstudio.com/).

### **Project Setup (One-Time Setup)**

1.  **Clone the Repository (or Download):**
    If you're cloning from GitHub, use Git:
    ```bash
    git clone [https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git](https://github.com/YOUR_USERNAME/YOUR_REPO_NAME.git)
    cd YOUR_REPO_NAME # Replace with your actual repository name
    ```
    If you downloaded the ZIP, extract it and navigate to the project folder.
    (Example: `cd D:\Projects\BusFareCalculator`)

2.  **Open a Standalone PowerShell Window:**
    * Press `Windows Key + R`, type `powershell`, and press Enter.
    * Navigate to your project directory (e.g., `cd D:\Projects\BusFareCalculator`).

3.  **Clean Up (Ensure a Fresh Start):**
    If you had previous attempts or issues, run these commands to ensure a clean environment:
    ```powershell
    deactivate # Deactivate any existing virtual environment (may show error if none, which is fine)
    Remove-Item -Recurse -Force .\venv -ErrorAction SilentlyContinue # Delete old venv
    Remove-Item -Recurse -Force .\__pycache__ -ErrorAction SilentlyContinue # Delete Python cache
    # Clear Flask environment variables (for current session)
    Remove-Item Env:FLASK_APP -ErrorAction SilentlyContinue
    Remove-Item Env:FLASK_DEBUG -ErrorAction SilentlyContinue
    Remove-Item Env:FLASK_ENV -ErrorAction SilentlyContinue
    ```

4.  **Set PowerShell Execution Policy:**
    This allows PowerShell to run local scripts (like virtual environment activation). This command needs to be run *once per PowerShell session* or until you close the window.
    ```powershell
    Set-ExecutionPolicy -Scope Process -Force -ExecutionPolicy Bypass
    ```

5.  **Create a Virtual Environment:**
    This creates an isolated Python environment for your project's dependencies.
    ```powershell
    python -m venv venv
    ```

6.  **Activate the Virtual Environment:**
    ```powershell
    . .\venv\Scripts\Activate.ps1
    ```
    You should see `(venv)` appear at the beginning of your prompt, indicating success.

7.  **Install Project Dependencies:**
    Install Flask and Pandas, which are required for the project.
    ```powershell
    pip install Flask pandas
    ```

8.  **Ensure `bus_routes_data.json` is Present:**
    Make sure the `bus_routes_data.json` file (containing all your bus route data) is located directly in your project's root folder (`D:\Projects\BusFareCalculator\bus_routes_data.json`). This file should have been generated in the "Data Preparation" phase of development.

### **Running the Application**

Once the setup is complete, you can run the application:

1.  **Open your Standalone PowerShell window.**
2.  **Navigate to your project directory:**
    ```powershell
    cd D:\Projects\BusFareCalculator
    ```
3.  **Activate your Virtual Environment:**
    ```powershell
    . .\venv\Scripts\Activate.ps1
    ```
    (Remember to run `Set-ExecutionPolicy -Scope Process -Force -ExecutionPolicy Bypass` first if you opened a new PowerShell window and haven't run it yet.)

4.  **Set Flask Environment Variables:**
    ```powershell
    $env:FLASK_APP = "app.py"
    $env:FLASK_DEBUG = "1"
    ```

5.  **Start the Flask Development Server:**
    ```powershell
    flask run
    ```
    You should see output similar to:
    ```
    Loaded 26 routes from bus_routes_data.json successfully.
    Collected 145 unique stops.
     * Serving Flask app 'app.py'
     * Debug mode: on
    WARNING: This is a development server. Do not use it in a production deployment.
     * Running on [http://127.0.0.1:5000](http://127.0.0.1:5000)
    Press CTRL+C to quit
    ```

6.  **Access the Application:**
    Open your web browser and go to `http://127.0.0.1:5000`.

    * You will first see the **Welcome Page**. Click "Get Started".
    * On the **Calculator Page**, start typing in the Origin and Destination fields. You should see autocomplete suggestions appear.
    * Select valid stops, then click "Calculate Distance".
    * Click "Know Bus Fare" and select AC/Non-AC options.

## 📁 **Folder Structure**

Your project directory should have the following structure:
BusFareCalculator/
├── venv/                 (Python Virtual Environment - ignored by Git)
├── pycache/          (Python cached files - ignored by Git)
├── app.py                (Flask Backend Application)
├── bus_routes_data.json  (Processed Bus Fare Data)
├── .gitignore            (Git ignore rules)
├── README.md             (This file)
├── templates/
│   ├── index.html        (Welcome Page HTML)
│   └── selection.html    (Main Calculator Page HTML)
└── static/
├── css/
│   └── style.css     (Unified CSS Styling)
└── js/
└── script.js     (Frontend JavaScript Logic)


## 🐛 **Troubleshooting Common Issues**

* **`ModuleNotFoundError: No module named 'Flask'` (or `pandas`)**: Ensure your virtual environment is activated (`(venv)` in prompt) and you've run `pip install Flask pandas`.
* **`File D:\Projects\BusFareCalculator\venv\Scripts\Activate.ps1 cannot be loaded...`**: Run `Set-ExecutionPolicy -Scope Process -Force -ExecutionPolicy Bypass` in your PowerShell window before activating the venv.
* **`POST /calculate HTTP/1.1" 404 -` (or other routes)**:
    * Ensure `app.py` is saved exactly as provided (UTF-8 encoding, no invisible characters).
    * Confirm your Flask server is actually running from a **standalone PowerShell window**, not the VS Code integrated terminal (unless you're sure it's configured identically).
    * Make sure `app.py` is specified correctly via `$env:FLASK_APP = "app.py"`.
    * Perform a hard refresh (`Ctrl+F5`) in your browser.
* **Autocomplete Suggestions Not Appearing**:
    * Check your browser's Developer Console (F12, then Console tab) for any red JavaScript errors.
    * In the Network tab, ensure the `/stops` request is successful (Status 200).
    * Verify `allStopsData` is populated in the Console (`type allStopsData` and press Enter).
    * Ensure all HTML IDs and CSS class names exactly match those in the provided code.
* **"No direct bus routes found..." error on calculation**: This means the backend didn't find a direct fare for the normalized origin and destination.
    * Double-check `bus_routes_data.json` for exact stop name spellings (e.g., `Mirpur-12` vs `Mirpur-12`).
    * Ensure you are selecting from the autocomplete suggestions, as they use the correct normalized names.
* **Layout Jumping/Shifting**: Ensure `static/css/style.css` contains the `position: relative;` for `.form-group` and the `min-height` for `.form-group.has-suggestions-space` as provided in the latest CSS, and `overflow: visible;` for `.container`.
