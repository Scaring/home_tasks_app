# QuestBoard — Daily Task Tracker for Kids & Parents

A game-mode daily task tracker for kids and parents. The app runs on your home computer and can be opened from any phone, tablet, or computer on the same Wi-Fi network.

---

## Step 1: Install Node.js

You need **Node.js (v20 or newer, LTS recommended)**, which also installs `npm`.

### macOS
1. Go to [https://nodejs.org](https://nodejs.org) and download the **LTS** installer for macOS (`.pkg`).
2. Double-click the downloaded file and follow the installation prompts.
3. Verify the installation by opening **Terminal** (`Cmd + Space`, type `Terminal`, press `Enter`) and running:
   ```bash
   node -v
   npm -v
   ```
   Both commands should print version numbers (e.g., `v22.x.x` and `10.x.x`).

### Windows
1. Go to [https://nodejs.org](https://nodejs.org) and download the **LTS** installer for Windows (`.msi`).
2. Run the installer and follow the prompts (keep the default options, including **"Add to PATH"**).
3. Verify the installation by opening **Command Prompt** or **PowerShell** (press `Win`, type `cmd` or `PowerShell`, press `Enter`) and running:
   ```powershell
   node -v
   npm -v
   ```
   Both commands should print version numbers.

---

## Step 2: Download the Application from GitHub

1. Open your web browser and go to the project page: [https://github.com/Scaring/home_tasks_app](https://github.com/Scaring/home_tasks_app)
2. Click the green **Code** button, then click **Download ZIP**.
3. Save the file to a location you can find easily, such as your **Desktop** or **Downloads** folder.

---

## Step 3: Extract the Project Files

The downloaded file is a compressed `.zip` archive. Extract it so you have a normal folder:

- **macOS:** Double-click `home_tasks_app-main.zip`. macOS extracts it automatically into a folder named `home_tasks_app-main`. Move that folder somewhere convenient, such as `Documents`.
- **Windows:** Right-click `home_tasks_app-main.zip`, select **Extract All...**, and click **Extract**. Open the extracted `home_tasks_app-main` folder.

> **Note:** GitHub names the downloaded folder `home_tasks_app-main` (repository name plus `-main`). Use this folder name in the commands below.

---

## Step 4: Open the Project Folder in a Terminal

Open a terminal inside the project folder (`home_tasks_app-main`).

- **macOS:** Open **Terminal** and run (replace the path with where you placed the folder):
  ```bash
  cd /path/to/home_tasks_app-main
  ```
- **Windows:** Open **PowerShell** or **Command Prompt** and run (replace the path with where you placed the folder):
  ```powershell
  cd C:\path\to\home_tasks_app-main
  ```
  *(Tip: On Windows, you can also open the folder in File Explorer, click the address bar, type `cmd`, and press `Enter`.)*

---

## Step 5: Install Dependencies

In the project folder, install the required packages:

```bash
npm install
```

Wait until the installation finishes. You only need to run this once (or after dependencies change).

---

## Step 6: Build and Start the Application

> **Important:** Do **not** use `npm run dev` when accessing the app from mobile devices. The Vite dev server (`localhost:5173`) only listens on your computer by default. Instead, build the frontend and run the production server on port `3001`.

1. Build the frontend (run this once, and again whenever frontend code changes):
   ```bash
   npm run build
   ```

2. Start the server:
   ```bash
   npm start
   ```

3. You should see:
   ```text
   QuestBoard API server running on http://localhost:3001
   ```
   You can verify it works on the same computer by opening [http://localhost:3001](http://localhost:3001) in your browser. Leave this terminal window open while using the app.

---

## Step 7: Allow Local Network Access (Firewall)

The first time you run `npm start`, your operating system may ask for firewall permission:

- **macOS:** When prompted *"Do you want the application 'node' to accept incoming network connections?"*, click **Allow**.
- **Windows:** When **Windows Defender Firewall** prompts you, check **Private networks** and click **Allow access**.
  - If you are not prompted and phones cannot connect, open **Windows Defender Firewall with Advanced Security** → **Inbound Rules** → **New Rule** → **Port** → **TCP** → Specific local ports: `3001` → **Allow the connection** → check **Private** → name it `QuestBoard`.

---

## Step 8: Find Your Computer's Local IP Address

Make sure your computer is connected to your home Wi-Fi network, then find its local IP address.

### macOS
Open a new **Terminal** window and run:
```bash
ipconfig getifaddr en0
```
If that prints nothing, try:
```bash
ipconfig getifaddr en1
```
*(Alternatively: **System Settings** → **Wi-Fi** → click **Details...** next to your network → look for **IP Address**.)*

### Windows
Open a new **Command Prompt** or **PowerShell** window and run:
```powershell
ipconfig
```
Look under **Wireless LAN adapter Wi-Fi** (or **Ethernet adapter** if wired) and find the **IPv4 Address**, for example `192.168.1.50`.

---

## Step 9: Open the App on a Mobile Device

1. Connect your phone or tablet to the **same home Wi-Fi network** as your computer (avoid "Guest" Wi-Fi networks, which usually block device-to-device connections).
2. Open a mobile browser (Safari on iOS, Chrome on Android).
3. Enter the following address using the IP address from Step 8:
   ```text
   http://<YOUR-IP-ADDRESS>:3001
   ```
   For example:
   ```text
   http://192.168.1.50:3001
   ```
4. *(Optional)* Add it to your phone's home screen for quick access:
   - **iOS (Safari):** Tap the **Share** button → **Add to Home Screen**.
   - **Android (Chrome):** Tap the **Menu (⋮)** → **Add to Home screen**.

---

## Tips for Reliable Daily Use

- **Change the default parent PIN:** The default parent PIN is `1234`. Change it in the app before the family starts using it.
- **Keep the computer awake:** If the computer goes to sleep, mobile devices will not be able to connect. Adjust your power/sleep settings while the server is running (on macOS you can also run `caffeinate` in a separate terminal).
- **Fixed IP address:** Home routers sometimes assign a new IP address after a reboot. Set a **DHCP reservation** for your computer in your router's settings so the bookmark URL stays the same.
- **Back up your data:** All family and task data is stored locally in `server/data/db.json`. Back up this file regularly.
- **Local network only:** The app runs over plain HTTP and is intended for your home Wi-Fi only. Do not expose port `3001` directly to the public internet.
