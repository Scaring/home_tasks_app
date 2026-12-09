The frontend calls the API with relative paths (/api/... in src/api.ts), so each device uses whatever address it loaded the app from. The Express server calls app.listen(PORT) without a host, so Node listens on all network interfaces, including your Wi-Fi address.

The one thing to avoid is npm run dev. The Vite dev server on port 5173 only listens on localhost by default, so phones would not reach it. Serve the production build from the Express server on port 3001 instead.

Setup on the home computer

Build the frontend once, and again after any frontend change:

npm run build

Start the server:

npm start

It serves the app and the API together on port 3001.
Find the computer's Wi-Fi address (on macOS):

ipconfig getifaddr en0

If that prints nothing, try en1.
On any phone or computer on the same Wi-Fi, open http://<that-address>:3001, for example http://192.168.1.50:3001.
Making it reliable

Fixed address: home routers often change the computer's IP after a reboot. In your router's admin page, set a DHCP reservation for the computer so its address stays the same. Otherwise the family's bookmark will break.
Keep it awake: if the computer sleeps, nobody can connect. In System Settings, set it to not sleep when on power, or run caffeinate in a terminal while you want it available.
Firewall prompt: macOS may ask whether to allow incoming connections for Node. Click Allow.
Start automatically: if you want the server to run without a terminal open, a tool like pm2 can keep it running and restart it after a reboot. That needs a small extra setup.
Hostname option: http://<Computer-Name>.local:3001 often works on iPhones and Macs, but many Android phones don't resolve .local names, so the IP address is the safer choice.
Limits and things to know

Wi-Fi only: the app works only on your home network. Reaching it from outside (for example, from work) would need a VPN such as Tailscale. That's a separate step.
Guest networks: many routers isolate guest Wi-Fi, so phones on it can't reach the computer. Put family devices on the main network.
Data stays on your computer: all data lives in server/data/db.json. Back it up regularly, since a disk failure would lose everything.
Access control: anyone on your Wi-Fi can open the app, and the parent PIN is still the default 1234. Change it in the app before the family starts using it.
Plain HTTP: the connection isn't encrypted. That's fine on a home network, but don't expose it to the internet this way.
I'm still in Ask mode, so I haven't run anything or changed any files. If you want, I can write a launch script or a pm2 config for the auto-start and restart part. That would need Agent mode.