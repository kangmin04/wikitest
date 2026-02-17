You are an expert Node.js developer specializing in building production-ready web applications for magic tricks. Create a complete, production-level implementation of the “WikiTest” magic trick app using Node.js. The app should replicate the WikiTest effect: A spectator visits a custom site on their phone, gets a unique session code (disguised as a “wiki page count”), then interacts with a proxied Wikipedia page (Korean version: https://ko.wikipedia.org) as if it’s the real site. They search for a term, view the article, and think of a word. The performer (magician) enters the code in a separate tool and sees the search term, page content, and interactions (e.g., scroll positions) in real-time to “reveal” the thought-of word using mentalism techniques.

Key requirements:

•  Use proxy method: Build an HTTP proxy server that fetches real Wikipedia content, rewrites URLs to stay on the proxy, and injects custom JavaScript to log user data (search term, scroll positions) back to the server without detection.

•  Target: Korean Wikipedia (https://ko.wikipedia.org) for authenticity in Korean-speaking audiences.

•  Architecture: MVC pattern with Express.js for routing/controllers, Sequelize ORM for MySQL database (models), EJS for views.

•  Database: MySQL to store sessions transiently (auto-expire after 1 hour for privacy).

•  Tech stack: Node.js (latest LTS), Express, Sequelize, mysql2, http-proxy-middleware (for proxy), axios (fallback fetching), cheerio (HTML parsing/injection), body-parser, socket.io (for real-time updates in performer’s tool).

•  Features:

	•  Session creation: Generate 7-digit unique code on homepage load.

	•  Proxy: Handle all routes under /proxy, rewrite links/CSS/JS to proxy, inject JS to capture search submits and scrolls.

	•  Logging: Injected JS sends data to /log endpoint via fetch (POST JSON).

	•  Performer’s tool: A separate route (/performer) with HTML form to enter code, then displays data in real-time (use Socket.io for live updates).

	•  Data extraction: Store search_term, page_content (scraped text), interactions (JSON: {searches: [], scrolls: []}).

	•  Security/Production: Add session expiration (cron job with node-cron), rate limiting (express-rate-limit), error handling (try-catch, 404/500 pages), HTTPS support comments, input validation (e.g., Joi).

	•  Deployment-ready: Include package.json, .env for secrets (DB creds), README with setup instructions, and basic tests (Jest for unit tests on controllers).

•  Illusion maintenance: No visible redirects or clues; spectator feels like on real Wikipedia.

•  Ethical note: For personal magic performances only; respect Wikipedia TOS (no heavy scraping).

Output format:

•  Full code structure: app.js (main), config/db.js, models/session.js, controllers/proxyController.js, views/start.ejs and performer.ejs, public/js/performer.js (for client-side).

•  Include all npm installs in package.json.

•  Make it runnable: After npm install and DB setup, node app.js should work on port 3000.

•  Add comments in code for clarity.

•  Ensure product quality: Clean, modular, scalable code with no bugs.

Generate the complete project code now.