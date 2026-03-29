import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

// Generate API key
export const generateApiKey = async (req, res) => {
  try {
    const { name, permissions, rateLimitTier = 'STANDARD' } = req.body;
    const companyId = req.user.companyId;
    const userId = req.user.id;

    // Validate permissions
    const validPermissions = ['read:expenses', 'write:expenses', 'read:users', 'write:users', 'read:reports', 'read:analytics'];
    const invalidPermissions = permissions.filter(p => !validPermissions.includes(p));
    
    if (invalidPermissions.length > 0) {
      return res.status(400).json({
        error: 'Invalid permissions',
        message: `Invalid permissions: ${invalidPermissions.join(', ')}`
      });
    }

    // Generate unique API key
    const keyId = uuidv4();
    const keySecret = crypto.randomBytes(32).toString('hex');
    const apiKey = `rk_${keyId}_${keySecret}`;

    // Hash key for storage
    const hashedKey = crypto.createHash('sha256').update(apiKey).digest('hex');

    // Save to database
    const apiKeyRecord = await prisma.apiKey.create({
      data: {
        companyId,
        createdById: userId,
        name,
        keyId,
        hashedKey,
        permissions: JSON.stringify(permissions),
        rateLimitTier,
        isActive: true,
        expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000) // 1 year
      }
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId,
        title: 'API Key Generated',
        message: `New API key "${name}" has been generated.`,
        type: 'INFO',
        link: '/admin/api-keys'
      }
    });

    res.status(201).json({
      apiKey: {
        id: apiKeyRecord.id,
        name: apiKeyRecord.name,
        keyId: apiKeyRecord.keyId,
        apiKey: apiKey, // Only return full key once during creation
        permissions: JSON.parse(apiKeyRecord.permissions),
        rateLimitTier: apiKeyRecord.rateLimitTier,
        createdAt: apiKeyRecord.createdAt,
        expiresAt: apiKeyRecord.expiresAt
      },
      message: 'API key generated successfully'
    });

  } catch (error) {
    console.error('Generate API key error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to generate API key'
    });
  }
};

// Get API keys for company
export const getApiKeys = async (req, res) => {
  try {
    const companyId = req.user.companyId;

    const apiKeys = await prisma.apiKey.findMany({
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

    // Don't return actual keys, just metadata
    const sanitizedKeys = apiKeys.map(key => ({
      id: key.id,
      name: key.name,
      keyId: key.keyId,
      permissions: JSON.parse(key.permissions),
      rateLimitTier: key.rateLimitTier,
      isActive: key.isActive,
      lastUsedAt: key.lastUsedAt,
      createdAt: key.createdAt,
      expiresAt: key.expiresAt,
      createdBy: key.createdBy
    }));

    res.json({ apiKeys: sanitizedKeys });

  } catch (error) {
    console.error('Get API keys error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to fetch API keys'
    });
  }
};

// Revoke API key
export const revokeApiKey = async (req, res) => {
  try {
    const { id } = req.params;
    const companyId = req.user.companyId;
    const keyId = parseInt(id);

    // Verify key belongs to company
    const existingKey = await prisma.apiKey.findFirst({
      where: {
        id: keyId,
        companyId
      }
    });

    if (!existingKey) {
      return res.status(404).json({
        error: 'API key not found',
        message: 'API key not found or access denied'
      });
    }

    // Revoke key
    await prisma.apiKey.update({
      where: { id: keyId },
      data: {
        isActive: false,
        revokedAt: new Date()
      }
    });

    // Create notification
    await prisma.notification.create({
      data: {
        userId: req.user.id,
        title: 'API Key Revoked',
        message: `API key "${existingKey.name}" has been revoked.`,
        type: 'WARNING',
        link: '/admin/api-keys'
      }
    });

    res.json({
      message: 'API key revoked successfully'
    });

  } catch (error) {
    console.error('Revoke API key error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to revoke API key'
    });
  }
};

// Middleware to validate API key
export const validateApiKey = async (req, res, next) => {
  try {
    const apiKey = req.headers['x-api-key'];
    
    if (!apiKey) {
      return res.status(401).json({
        error: 'API key required',
        message: 'Please provide an API key in X-API-Key header'
      });
    }

    // Find API key in database
    const keyRecord = await prisma.apiKey.findFirst({
      where: {
        isActive: true
      },
      include: {
        company: true
      }
    });

    if (!keyRecord) {
      return res.status(401).json({
        error: 'Invalid API key',
        message: 'The provided API key is invalid or has been revoked'
      });
    }

    // Verify key
    const hashedKey = crypto.createHash('sha256').update(apiKey).digest('hex');
    
    // Try to match with any active key for this company
    const validKey = await prisma.apiKey.findFirst({
      where: {
        companyId: keyRecord.companyId,
        hashedKey,
        isActive: true,
        OR: [
          { expiresAt: null },
          { expiresAt: { gt: new Date() } }
        ]
      }
    });

    if (!validKey) {
      return res.status(401).json({
        error: 'Invalid API key',
        message: 'The provided API key is invalid or has been revoked'
      });
    }

    // Update last used timestamp
    await prisma.apiKey.update({
      where: { id: validKey.id },
      data: { lastUsedAt: new Date() }
    });

    // Attach key info to request
    req.apiKey = {
      id: validKey.id,
      name: validKey.name,
      permissions: JSON.parse(validKey.permissions),
      rateLimitTier: validKey.rateLimitTier,
      companyId: validKey.companyId
    };

    next();

  } catch (error) {
    console.error('API key validation error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to validate API key'
    });
  }
};

// Check API key permissions
export const checkPermission = (permissions, requiredPermission) => {
  return permissions.includes(requiredPermission) || permissions.includes('*');
};

// Rate limiting based on API key tier
export const getRateLimitForTier = (tier) => {
  const tiers = {
    'BASIC': { windowMs: 60 * 1000, max: 100 },    // 100 requests per minute
    'STANDARD': { windowMs: 60 * 1000, max: 1000 }, // 1000 requests per minute
    'PREMIUM': { windowMs: 60 * 1000, max: 5000 }, // 5000 requests per minute
    'ENTERPRISE': { windowMs: 60 * 1000, max: 10000 } // 10000 requests per minute
  };
  
  return tiers[tier] || tiers['STANDARD'];
};