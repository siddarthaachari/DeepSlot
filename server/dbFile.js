const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');

const filePath = path.join(__dirname, 'data', 'users.json');

function read() {
  if (!fs.existsSync(filePath)) return [];
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (e) {
    return [];
  }
}

function write(data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

async function findUserByEmail(email) {
  const users = read();
  return users.find((u) => u.email === email) || null;
}

async function findUserById(id) {
  const users = read();
  return users.find((u) => u.id === id) || null;
}

async function createUser({ email, passwordHash, fullName, role, phone, address, officeId }) {
  const users = read();
  const id = (Date.now()).toString();
  const user = { id, email, passwordHash, fullName, role, phone: phone || null, address: address || null, officeId: officeId || null };
  users.push(user);
  write(users);
  return user;
}

async function updatePassword(email, newHash) {
  const users = read();
  const idx = users.findIndex((u) => u.email === email);
  if (idx === -1) return null;
  users[idx].passwordHash = newHash;
  write(users);
  return users[idx];
}

module.exports = { findUserByEmail, findUserById, createUser, updatePassword };
