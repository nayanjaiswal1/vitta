
const patterns = {
    amount: /(?:₹|Rs\.?|INR|USD|\$|EUR|€)\s*(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)|(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\s*(?:rs|rupees?|dollars?|euros?)/gi,
    number: /\b(\d{1,3}(?:,\d{3})*(?:\.\d{2})?)\b/g,
};

function extractAmount(message) {
    let match;

    // Try currency symbols first
    const amountRegex = new RegExp(patterns.amount);
    match = amountRegex.exec(message);

    if (match) {
        console.log("Matched currency regex:", match);
        return "Currency Match";
    }

    // Fallback: Try plain numbers
    const numberRegex = new RegExp(patterns.number);
    match = numberRegex.exec(message);

    if (match) {
        console.log("Matched number regex:", match);
        const amountStr = match[1];
        const amount = parseFloat(amountStr.replace(/,/g, ''));

        if (!isNaN(amount)) {
            return { amount, raw: match[0] };
        }
    }

    return null;
}

const message = "@Pune 50 FOOD";
const result = extractAmount(message);
console.log("Result:", result);
