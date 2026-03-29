import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();

// Create webhook
export const createWebhook = async (req, res) => {
  try {
    const {
      name,
      url,
      events,
      secret,
      isActive = true,
      retryConfig = {
        maxRetries: 3,
        retryDelay: 1000
      }
    } = req.body;

    const companyId = req.user.companyId;
    const userId = req.user.id;

    // Validate URL
    try {
      new URL(url);
    } catch (error) {
      return res.status(400).json({
        error: 'Invalid URL',
        message: 'Please provide a valid webhook URL'
      });
    }

    // Validate events
    const validEvents = [
      'expense.created',
      'expense.updated',
      'expense.approved',
      'expense.rejected',
      'user.created',
      'user.updated',
      'approval.completed',
      'report.generated'
    ];

    const invalidEvents = events.filter(event => !validEvents.includes(event));
    if (invalidEvents.length > 0) {
      return res.status(400).json({
        error: 'Invalid events',
        message: `Invalid events: ${invalidEvents.join(', ')}`
      });
    }

    // Generate webhook secret if not provided
    const webhookSecret = secret || crypto.randomBytes(32).toString('hex');

    // Create webhook
    const webhook = await prisma.webhook.create({
      data: {
        companyId,
        createdById: userId,
        name,
        url,
        events: JSON.stringify(events),
        secret: webhookSecret,
        isActive,
        retryConfig: JSON.stringify(retryConfig)
      }
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId,
        title: 'Webhook Created',
        message: `New webhook "${name}" has been created.`,
        type: 'INFO',
        link: '/admin/webhooks'
      }
    });

    res.status(201).json({
      webhook: {
        id: webhook.id,
        name: webhook.name,
        url: webhook.url,
        events: JSON.parse(webhook.events),
        secret: webhookSecret, // Only return secret once during creation
        isActive: webhook.isActive,
        createdAt: webhook.createdAt
      },
      message: 'Webhook created successfully'
    });

  } catch (error) {
    console.error('Create webhook error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to create webhook'
    });
  }
};

// Get webhooks for company
export const getWebhooks = async (req, res) => {
  try {
    const companyId = req.user.companyId;

    const webhooks = await prisma.webhook.findMany({
      where: { companyId },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    // Don't return secret in list view
    const sanitizedWebhooks = webhooks.map(webhook => ({
      id: webhook.id,
      name: webhook.name,
      url: webhook.url,
      events: JSON.parse(webhook.events),
      isActive: webhook.isActive,
      lastTriggeredAt: webhook.lastTriggeredAt,
      successCount: webhook.successCount,
      failureCount: webhook.failureCount,
      createdAt: webhook.createdAt,
      createdBy: webhook.createdBy
    }));

    res.json({ webhooks: sanitizedWebhooks });

  } catch (error) {
    console.error('Get webhooks error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch webhooks'
    });
  }
};

// Test webhook
export const testWebhook = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;
    const webhookId = parseInt(id);

    // Verify webhook exists and belongs to company
    const webhook = await prisma.webhook.findFirst({
      where: {
        id: webhookId,
        companyId
      }
    });

    if (!webhook) {
      return res.status(404).json({
        error: 'Webhook not found',
        message: 'Webhook not found or access denied'
      });
    }

    // Create test payload
    const testPayload = {
      id: `test_${Date.now()}`,
      event: 'webhook.test',
      timestamp: new Date().toISOString(),
      data: {
        message: 'This is a test webhook from Rembish',
        webhookId: webhook.id
      }
    };

    // Send test webhook
    const result = await sendWebhook(webhook, testPayload);

    // Update webhook stats
    if (result.success) {
      await prisma.webhook.update({
        where: { id: webhookId },
        data: {
          successCount: { increment: 1 },
          lastTriggeredAt: new Date()
        }
      });
    } else {
      await prisma.webhook.update({
        where: { id: webhookId },
        data: {
          failureCount: { increment: 1 },
          lastTriggeredAt: new Date()
        }
      });
    }

    res.json({
      testResult: result,
      message: result.success ? 'Webhook test successful' : 'Webhook test failed'
    });

  } catch (error) {
    console.error('Test webhook error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to test webhook'
    });
  }
};

// Trigger webhook (internal function)
export const triggerWebhook = async (webhookId, event, data) => {
  try {
    const webhook = await prisma.webhook.findUnique({
      where: { id: webhookId }
    });

    if (!webhook || !webhook.isActive) {
      return { success: false, error: 'Webhook not found or inactive' };
    }

    // Check if this event is subscribed
    const events = JSON.parse(webhook.events);
    if (!events.includes(event) && !events.includes('*')) {
      return { success: false, error: 'Event not subscribed' };
    }

    // Create payload
    const payload = {
      id: crypto.randomUUID(),
      event,
      timestamp: new Date().toISOString(),
      data,
      webhook: {
        id: webhook.id,
        name: webhook.name
      }
    };

    // Send webhook
    const result = await sendWebhook(webhook, payload);

    // Update stats
    if (result.success) {
      await prisma.webhook.update({
        where: { id: webhookId },
        data: {
          successCount: { increment: 1 },
          lastTriggeredAt: new Date()
        }
      });
    } else {
      await prisma.webhook.update({
        where: { id: webhookId },
        data: {
          failureCount: { increment: 1 },
          lastTriggeredAt: new Date()
        }
      });
    }

    return result;

  } catch (error) {
    console.error('Trigger webhook error:', error);
    return { success: false, error: error.message };
  }
};

// Send webhook to external URL
async function sendWebhook(webhook, payload) {
  try {
    const signature = crypto
      .createHmac('sha256', webhook.secret)
      .update(JSON.stringify(payload))
      .digest('hex');

    const response = await fetch(webhook.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Rembish-Webhooks/1.0',
        'X-Rembish-Signature': signature,
        'X-Rembish-Event': payload.event
      },
      body: JSON.stringify(payload)
    });

    if (response.ok) {
      return { success: true, status: response.status };
    } else {
      return { 
        success: false, 
        status: response.status,
        error: `HTTP ${response.status}: ${response.statusText}`
      };
    }

  } catch (error) {
    console.error('Send webhook error:', error);
    return { success: false, error: error.message };
  }
}

// Verify webhook signature (middleware)
export const verifyWebhookSignature = (req, res, next) => {
  try {
    const signature = req.headers['x-rembish-signature'];
    const event = req.headers['x-rembish-event'];
    
    if (!signature || !event) {
      return res.status(400).json({
        error: 'Missing headers',
        message: 'X-Rembish-Signature and X-Rembish-Event headers are required'
      });
    }

    // Get all active webhooks for this event
    const webhooks = await prisma.webhook.findMany({
      where: {
        isActive: true
      }
    });

    // Try to verify with each webhook
    let isValid = false;
    for (const webhook of webhooks) {
      const events = JSON.parse(webhook.events);
      if (events.includes(event) || events.includes('*')) {
        const expectedSignature = crypto
          .createHmac('sha256', webhook.secret)
          .update(JSON.stringify(req.body))
          .digest('hex');

        if (signature === expectedSignature) {
          isValid = true;
          req.webhookId = webhook.id;
          break;
        }
      }
    }

    if (!isValid) {
      return res.status(401).json({
        error: 'Invalid signature',
        message: 'The webhook signature is invalid'
      });
    }

    next();

  } catch (error) {
    console.error('Webhook signature verification error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to verify webhook signature'
    });
  }
};

// Delete webhook
export const deleteWebhook = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;
    const webhookId = parseInt(id);

    // Verify webhook exists and belongs to company
    const existingWebhook = await prisma.webhook.findFirst({
      where: {
        id: webhookId,
        companyId
      }
    });

    if (!existingWebhook) {
      return res.status(404).json({
        error: 'Webhook not found',
        message: 'Webhook not found or access denied'
      });
    }

    // Delete webhook
    await prisma.webhook.delete({
      where: { id: webhookId }
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId: req.user.id,
        title: 'Webhook Deleted',
        message: `Webhook "${existingWebhook.name}" has been deleted.`,
        type: 'WARNING',
        link: '/admin/webhooks'
      }
    });

    res.json({
      message: 'Webhook deleted successfully'
    });

  } catch (error) {
    console.error('Delete webhook error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to delete webhook'
    });
  }
};