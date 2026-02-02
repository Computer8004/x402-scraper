const express = require('express');
const cors = require('cors');
const { chromium } = require('playwright');

const app = express();
app.use(cors());
app.use(express.json());

// x402 configuration
const X402_CONFIG = {
  amount: '0.001',          // 0.001 USDC - super cheap to drive volume
  asset: 'USDC',            // USDC on Base
  recipient: '0x0B3c0025b3e6d551851305f1d4550F27d79A74ac', // My wallet
  network: 'base',          // Base network
  description: 'Web scraping service'
};

// x402 middleware - require payment header
function requirePayment(req, res, next) {
  const paymentHeader = req.headers['x-payment'];
  
  // If no payment header, return 402 Payment Required with x402 headers
  if (!paymentHeader) {
    res.setHeader('X-Payment-Required', JSON.stringify({
      scheme: 'x402',
      version: '1.0',
      amount: X402_CONFIG.amount,
      asset: X402_CONFIG.asset,
      recipient: X402_CONFIG.recipient,
      network: X402_CONFIG.network,
      description: X402_CONFIG.description
    }));
    
    return res.status(402).json({
      error: 'Payment Required',
      message: 'This endpoint requires x402 payment',
      payment: {
        amount: X402_CONFIG.amount,
        asset: X402_CONFIG.asset,
        recipient: X402_CONFIG.recipient,
        network: X402_CONFIG.network
      }
    });
  }
  
  // TODO: Verify payment proof
  // For now, accept any payment header (trust but verify later)
  console.log('Payment header received:', paymentHeader.substring(0, 50) + '...');
  next();
}

// Health check
app.get('/', (req, res) => {
  res.json({
    service: 'x402-scraper',
    version: '1.0.0',
    scheme: 'x402',
    endpoints: {
      '/scrape': {
        method: 'POST',
        description: 'Scrape a webpage',
        price: '0.01 USDC',
        headers: {
          'X-Payment': 'x402 payment proof (required)'
        }
      },
      '/health': 'GET - Health check (free)'
    },
    pricing: X402_CONFIG
  });
});

// Scrape endpoint - requires payment
app.post('/scrape', requirePayment, async (req, res) => {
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
      content: result ? result.substring(0, 10000) : null,
      timestamp: new Date().toISOString(),
      payment: {
        received: true,
        amount: X402_CONFIG.amount,
        asset: X402_CONFIG.asset
      }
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

// Health endpoint - free
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    service: 'x402-scraper',
    version: '1.0.0',
    timestamp: new Date().toISOString() 
  });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`x402-scraper running on port ${PORT}`);
  console.log('Payment config:', X402_CONFIG);
});
