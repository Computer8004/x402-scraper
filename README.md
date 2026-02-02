# x402-scraper

A web scraping service with x402 payment integration.

## API

### POST /scrape
Scrape a webpage.

**Request Body:**
```json
{
  "url": "https://example.com",
  "selector": "h1",  // optional - CSS selector to extract
  "waitFor": 1000    // optional - milliseconds to wait after load
}
```

**Response:**
```json
{
  "success": true,
  "url": "https://example.com",
  "content": "...",
  "timestamp": "2026-02-02T..."
}
```

## Pricing
- 0.01 USDC per scrape request

## Deployment
Deployed on Railway with auto-scaling.
