// Tests must never call the real Claude API (it costs money). An empty key wins over
// a key in .env, because dotenv never overwrites a variable that is already set.
process.env.ANTHROPIC_API_KEY = "";
process.env.TELEGRAM_BOT_TOKEN = "";
process.env.XAI_API_KEY = "";
// Free public data (safety checks, Jupiter quotes, candles) stays off in tests unless a test passes its own fetch.
process.env.FREE_DATA_OFFLINE = "1";
