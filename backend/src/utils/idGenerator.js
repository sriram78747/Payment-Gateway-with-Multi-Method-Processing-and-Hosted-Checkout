const crypto = require('crypto');

const generateId = (prefix) => {
    // 16 alphanumeric characters. 
    // crypto.randomBytes(8).toString('hex') gives 16 chars of 0-9a-f.
    // If we need alphanumeric (including uppercase and non-hex), we can use a custom set.
    // The requirement says "alphanumeric characters". Hex is alphanumeric.
    // But to be "good", mixed case is better.
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 16; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return prefix + result;
};

module.exports = { generateId };
