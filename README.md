# TRIP Poker Club

A dependency-free static site. Serve the repository root with any static web server
or publish it directly with GitHub Pages; no build step is required.

Player registrations (including phone numbers), tournament results and language
preference are stored in the visitor's browser on that device only. They are not
sent to the club or shared between visitors or devices. Clearing browser data
removes them. Tournament points are entered on the page and summed by player;
removing a registration does not erase that player's past results.

## Tournament director

The director page requires the included Node.js server (Node 18 or newer), not
static hosting. Set the `TD_PASSWORD` environment variable to a strong, unique
password and run `npm start`; open `/td` on the server. No password is included
in the repository. Without the variable, login is disabled. Deploy the server
behind HTTPS and do not publish the `td` directory through a separate static
server, which would bypass the login. Sessions expire after eight hours and are
cleared when the server restarts.

The TD tournament is stored only in the current browser on the current device,
not shared between directors or with the main site's registrations and ratings.
Clearing browser data or resetting the tournament removes it. Register up to 27
players before the first elimination. Seating and balancing are automatic; at
nine remaining players they move to the final table. Staff enter points manually
according to the tournament's scoring rules.

The clock uses 20-minute levels and a 15-minute break after every four levels.
The first blinds are 100/200, 200/400, 300/600 and 400/800. Subsequent levels
continue with 500/1,000, 600/1,200, 800/1,600 and 1,000/2,000, followed by
1,500/3,000, 2,000/4,000, 3,000/6,000 and 4,000/8,000; this progression
continues up to 100,000/200,000. Confirm the later levels and point awards with
the tournament organizer before play.
