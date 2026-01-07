const validateVPA = (vpa) => {
    if (!vpa) return false;
    // Regex: Before @: One or more alphanumeric, dots, underscores, hyphens
    // After @: One or more alphanumeric
    const regex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/;
    return regex.test(vpa);
};

const validateLuhn = (cardNumber) => {
    if (!cardNumber) return false;
    const cleanNum = cardNumber.replace(/[\s-]/g, '');
    if (!/^\d{13,19}$/.test(cleanNum)) return false;

    let sum = 0;
    let shouldDouble = false;
    // Loop from right to left
    for (let i = cleanNum.length - 1; i >= 0; i--) {
        let digit = parseInt(cleanNum.charAt(i));

        if (shouldDouble) {
            digit *= 2;
            if (digit > 9) digit -= 9;
        }

        sum += digit;
        shouldDouble = !shouldDouble;
    }
    return (sum % 10) === 0;
};

const getCardNetwork = (cardNumber) => {
    if (!cardNumber) return 'unknown';
    const cleanNum = cardNumber.replace(/[\s-]/g, '');

    if (cleanNum.startsWith('4')) return 'visa';

    // Mastercard: 51-55
    const twoDigits = parseInt(cleanNum.substring(0, 2));
    if (twoDigits >= 51 && twoDigits <= 55) return 'mastercard';

    // Amex: 34, 37
    if (twoDigits === 34 || twoDigits === 37) return 'amex';

    // RuPay: 60, 65, 81-89
    if (twoDigits === 60 || twoDigits === 65 || (twoDigits >= 81 && twoDigits <= 89)) return 'rupay';

    return 'unknown';
};

const validateExpiry = (month, year) => {
    if (!month || !year) return false;
    const m = parseInt(month);
    let y = parseInt(year);

    if (isNaN(m) || m < 1 || m > 12) return false;

    // Handle 2-digit year
    if (y < 100) {
        y += 2000;
    }

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1; // 1-indexed

    if (y < currentYear) return false;
    if (y === currentYear && m < currentMonth) return false;

    return true;
};

module.exports = {
    validateVPA,
    validateLuhn,
    getCardNetwork,
    validateExpiry
};
