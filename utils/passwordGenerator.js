const crypto = require('crypto');

/**
 * Generates a random string of a given length.
 * @param {number} length - The length of the string to generate.
 * @returns {string} - The generated random string.
 */
function generateRandomPassword(length = 16) {
    return crypto.randomBytes(Math.ceil(length / 2))
        .toString('hex') // convert to hexadecimal format
        .slice(0, length); // return required number of characters
}

module.exports = {
    generateRandomPassword
};
