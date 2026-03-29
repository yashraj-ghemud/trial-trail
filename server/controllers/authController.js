import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import axios from 'axios';

const prisma = new PrismaClient();

// Generate JWT token
const generateToken = (user) => {
  return jwt.sign(
    { 
      userId: user.id, 
      role: user.role, 
      companyId: user.companyId, 
      name: user.name 
    },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

// Get country currency from RestCountries API
const getCountryCurrency = async (countryName) => {
  try {
    const response = await axios.get(`https://restcountries.com/v3.1/name/${countryName}?fields=name,currencies`);
    const country = response.data[0];
    
    if (country && country.currencies) {
      const currencyCodes = Object.keys(country.currencies);
      return currencyCodes[0]; // Return first currency code
    }
    
    return 'USD'; // Default fallback
  } catch (error) {
    console.error('Error fetching country currency:', error);
    return 'USD'; // Default fallback
  }
};

// Signup controller
export const signup = async (req, res) => {
  try {
    const { name, email, password, companyName, country } = req.body;

    // Validate required fields
    if (!name || !email || !password || !companyName || !country) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Please provide all required information'
      });
    }

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    });

    if (existingUser) {
      return res.status(400).json({
        error: 'User already exists',
        message: 'An account with this email already exists'
      });
    }

    // Get country currency
    const currency = await getCountryCurrency(country);

    // Create company
    const company = await prisma.company.create({
      data: {
        name: companyName,
        country,
        currency
      }
    });

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create user with ADMIN role
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: 'ADMIN',
        companyId: company.id
      }
    });

    // Generate token
    const token = generateToken(user);

    // Create welcome notification
    await prisma.notification.create({
      data: {
        userId: user.id,
        title: 'Welcome to Rembish!',
        message: `Your company ${companyName} has been set up successfully. You can now manage users and approval rules.`,
        type: 'SUCCESS'
      }
    });

    res.status(201).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        companyId: user.companyId
      }
    });

  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to create account'
    });
  }
};

// Login controller
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate required fields
    if (!email || !password) {
      return res.status(400).json({
        error: 'Missing required fields',
        message: 'Please provide email and password'
      });
    }

    // Find user with company
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        company: true
      }
    });

    if (!user) {
      return res.status(401).json({
        error: 'Invalid credentials',
        message: 'Email or password is incorrect'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        error: 'Account deactivated',
        message: 'Your account has been deactivated. Please contact your administrator.'
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.passwordHash);

    if (!isValidPassword) {
      return res.status(401).json({
        error: 'Invalid credentials',
        message: 'Email or password is incorrect'
      });
    }

    // Generate token
    const token = generateToken(user);

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        companyId: user.companyId,
        company: {
          name: user.company.name,
          country: user.company.country,
          currency: user.company.currency
        }
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to login'
    });
  }
};

// Get current user info
export const getCurrentUser = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user.userId },
      include: {
        company: true
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        companyId: true,
        isActive: true,
        createdAt: true,
        company: {
          name: true,
          country: true,
          currency: true
        }
      }
    });

    if (!user) {
      return res.status(404).json({
        error: 'User not found',
        message: 'User account not found'
      });
    }

    res.json({ user });

  } catch (error) {
    console.error('Get current user error:', error);
    res.status(500).json({
      error: 'Internal server error',
      message: 'Failed to get user information'
    });
  }
};