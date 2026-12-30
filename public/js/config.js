// Every address of the game, in one place. The first one is the main address; everything else (links, pages, headers, checks) follows from here.
// api: it answers /api by itself. old: it sends its players on to the main address once MOVED is true.
// Only addresses that already belong to the game may stand here, because the server trusts them.
const local=typeof location!=='undefined'&&location.hostname==='localhost'&&globalThis.__sites; // tests only
export const SITES=local||[{url:'https://echoskim-game.web.app/'},{url:'https://echoskim.echoskim.workers.dev/',api:1},{url:'https://echoskim.pages.dev/',api:1,old:1}];
export const MOVED=!!local;
export const SITE=SITES[0].url;
export const GOOGLE_CLIENT_ID='1003734358380-u8lmekuga9gfnohirn8f5ju8humfr443.apps.googleusercontent.com';
export const ADS_ENABLED=false;
