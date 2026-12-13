// Place any global data in this file.
// You can import this data from anywhere in your site by using the `import` keyword.

export const SITE_TITLE = 'Louisville Data Guy';
export const SITE_DESCRIPTION =
	'Practical writing on data management and AI, from Louisville, Kentucky.';

// Riverside Coffee demo. The chat service on Render holds the Anthropic and Snowflake keys and also
// serves the weekly report; the dashboard runs on Streamlit Community Cloud.
export const CHAT_API = 'https://riverside-coffee-chat.onrender.com';
export const REPORT_URL = `${CHAT_API}/report`;
export const DASHBOARD_URL = 'https://riverside-coffee-demo-gnxrrqjn62lnr9nsbmqzpq.streamlit.app/';
// The weekly video lives on Cloudflare R2 (public r2.dev address); videos/latest.json names the newest week.
export const VIDEO_BASE = 'https://pub-b58484e38b3c45ff819c0a3f5f3c8f01.r2.dev';
export const DEMO_REPO = 'https://github.com/danimalfoster/riverside-coffee-demo';
