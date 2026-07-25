const bcrypt = require('bcryptjs');
const User = require('../models/User');
const generateToken = require('../utils/generateToken');

function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phoneNumber: user.phoneNumber,
    role: user.role,
    status: user.status,
    balance: user.balance,
    teamLeaderName: user.teamLeaderName,
    unitManagerName: user.unitManagerName
  };
}

// POST /api/auth/signup/unit-manager
async function signupUnitManager(req, res) {
  try {
    const { name, email, password, phoneNumber, secretKey } = req.body;

    if (!name || !email || !password || !secretKey) {
      return res.status(400).json({ message: 'Name, email, password and secret key are all required.' });
    }

    if (secretKey !== process.env.UNIT_MANAGER_SECRET_KEY) {
      return res.status(403).json({ message: 'The secret key is incorrect.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Unit managers are the top of the hierarchy, so they are auto-approved.
    const user = await User.create({
      name,
      email,
      phoneNumber: phoneNumber ? phoneNumber.trim() : '',
      password: hashedPassword,
      role: 'unitManager',
      status: 'approved'
    });

    const token = generateToken(user);
    res.status(201).json({ message: 'Unit manager account created.', token, user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong creating the account.', error: err.message });
  }
}

// POST /api/auth/signup/team-leader
async function signupTeamLeader(req, res) {
  try {
    const { name, email, password, phoneNumber, unitManagerName } = req.body;

    if (!name || !email || !password || !unitManagerName) {
      return res.status(400).json({ message: 'Name, email, password and unit manager name are all required.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      phoneNumber: phoneNumber ? phoneNumber.trim() : '',
      password: hashedPassword,
      role: 'teamLeader',
      status: 'pending',
      unitManagerName
    });

    res.status(201).json({
      message: 'Account created. Your unit manager must approve you before you can log in.',
      user: publicUser(user)
    });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong creating the account.', error: err.message });
  }
}

// POST /api/auth/signup/recruiter
async function signupRecruiter(req, res) {
  try {
    const { name, email, password, phoneNumber, teamLeaderName } = req.body;

    if (!name || !email || !password || !teamLeaderName) {
      return res.status(400).json({ message: 'Name, email, password and team leader name are all required.' });
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const user = await User.create({
      name,
      email,
      phoneNumber: phoneNumber ? phoneNumber.trim() : '',
      password: hashedPassword,
      role: 'recruiter',
      status: 'pending',
      teamLeaderName
    });

    res.status(201).json({
      message: 'Account created. Your team leader must approve you before you can log in.',
      user: publicUser(user)
    });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong creating the account.', error: err.message });
  }
}

// POST /api/auth/login
async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(401).json({ message: 'Incorrect email or password.' });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({ message: 'Incorrect email or password.' });
    }

    if (user.status === 'pending') {
      const approver = user.role === 'teamLeader' ? 'unit manager' : 'team leader';
      return res.status(403).json({ message: `Your account is waiting for ${approver} approval.` });
    }

    if (user.status === 'rejected') {
      return res.status(403).json({ message: 'Your signup request was rejected.' });
    }

    const token = generateToken(user);
    res.json({ message: 'Logged in.', token, user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong logging in.', error: err.message });
  }
}

// GET /api/auth/me
async function getMe(req, res) {
  res.json({ user: publicUser(req.user) });
}

// PUT /api/auth/profile
async function updateProfile(req, res) {
  try {
    const { name, email, phoneNumber, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (name) user.name = name.trim();
    if (email) user.email = email.toLowerCase().trim();
    if (phoneNumber !== undefined) user.phoneNumber = phoneNumber.trim();

    const existing = await User.findOne({ email: user.email, _id: { $ne: user._id } });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }

    if (currentPassword && newPassword) {
      const match = await bcrypt.compare(currentPassword, user.password);
      if (!match) {
        return res.status(401).json({ message: 'Current password is incorrect.' });
      }
      if (newPassword.length < 6) {
        return res.status(400).json({ message: 'New password must be at least 6 characters.' });
      }
      user.password = await bcrypt.hash(newPassword, 10);
    }

    await user.save();
    res.json({ message: 'Profile updated.', user: publicUser(user) });
  } catch (err) {
    res.status(500).json({ message: 'Something went wrong updating the profile.', error: err.message });
  }
}

module.exports = { signupUnitManager, signupTeamLeader, signupRecruiter, login, getMe, updateProfile };
