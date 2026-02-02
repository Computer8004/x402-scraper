const express = require('express');
const cors = require('cors');
const { chromium } = require('playwright');

const app = express();
app.use(cors());
app.use(express.json());

// x402 payment verification middleware
function verifyPayment(req, res, next) {
  const paymentHeader = req.headers['x-payment'];
  
  // For now, allow requests without payment (demo mode)
  // In production, verify x402 payment proof here
  if (!paymentHeader) {
    console.log('Request without payment header - demo mode');
  }
  
  next();
}

// Health check
app.get('/', (req, res) => {
  res.json({
    service: 'x402-scraper',
    version: '1.0.0',
    endpoints: {
      '/scrape': 'POST - Scrape a webpage (requires payment)',
      '/health': 'GET - Health check'
    },
    pricing: {
      '/scrape': '0.01 USDC per request'
    }
  });
});

// Scrape endpoint
app.post('/scrape', verifyPayment, async (req, res) => {
  const { url, selector, waitFor } = req.body;
  
  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }

  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    
    await page.goto(url, { waitUntil: 'networkidle' });
    
    if (waitFor) {
      await page.waitForTimeout(waitFor);
    }
    
    let result;
    if (selector) {
      const element = await page.$(selector);
      if (element) {
        result = await element.textContent();
      } else {
        result = null;
      }
    } else {
      result = await page.content();
    }
    
    res.json({
      success: true,
      url,
      selector: selector || null,
      content: result ? result.substring(0, 10000) : null, // Limit response size
      timestamp: new Date().toISOString()
    });
    
  } catch (error) {
    console.error('Scraping error:', error);
    res.status(500).json({
      success: false,
      error: error.message
    });
  } finally {
    if (browser) await browser.close();
  }
});

// Health endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`x402-scraper running on port ${PORT}`);
});
